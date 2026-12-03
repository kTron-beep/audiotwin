import { NextResponse } from 'next/server';
import { db, BUCKET } from '@/lib/db';
import { hashToken, socialUrl } from '@/lib/matching';
import { limited, ipOf } from '@/lib/util';
import { bodyTooLarge, sameOrigin } from '@/lib/security';
import { notifyMatchEmails } from '@/lib/notify-match';
import { cookies } from 'next/headers';
import { STATUS_COOKIE, STATUS_COOKIE_OPTIONS } from '@/lib/status-cookie';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
async function me(token: unknown) {
  if (typeof token !== 'string' || token.length < 40 || token.length > 64) return null;
  const { data } = await db().from('submissions')
    .select('id,matching_status,uploaded_image_path,extracted_card_country,extracted_card_age,extracted_card_zodiac,extracted_card_listening_time,extracted_card_joined_spotify,created_at,country,birth_year,own_zodiac,own_listening_time,own_spotify_joined')
    .eq('private_access_token_hash', await hashToken(token)).neq('matching_status', 'deleted').maybeSingle();
  return data;
}
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Request rejected.' }, { status: 403 });
  if (limited(ipOf(req), 'st', 60)) return NextResponse.json({ error: 'Slow down.' }, { status: 429 });
  if (bodyTooLarge(req, 2_000)) return NextResponse.json({ error: 'Request is too large.' }, { status: 413 });
  const { token, retryEmail } = await req.json().catch(() => ({}));
  const s = await me(token); if (!s) return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  const sb = db();
  const signed = s.uploaded_image_path ? await sb.storage.from(BUCKET).createSignedUrl(s.uploaded_image_path, 600) : null;
  const out: any = {
    status: s.matching_status, cardUrl: signed?.data?.signedUrl ?? null, createdAt: s.created_at,
    card: { country: s.extracted_card_country, age: s.extracted_card_age, zodiac: s.extracted_card_zodiac, listening: s.extracted_card_listening_time, joinedSpotify: s.extracted_card_joined_spotify },
    viewer: { country: s.country, birthYear: s.birth_year, zodiac: s.own_zodiac, listening: s.own_listening_time, joinedSpotify: s.own_spotify_joined },
  };
  if (s.matching_status === 'matched') {
    const { data: m } = await sb.from('matches').select('id,submission_a_id,submission_b_id,share_a_opt_in,share_b_opt_in').eq('status', 'confirmed').or(`submission_a_id.eq.${s.id},submission_b_id.eq.${s.id}`).maybeSingle();
    const pid = m && (m.submission_a_id === s.id ? m.submission_b_id : m.submission_a_id);
    if (pid && retryEmail !== false) out.emailNotification = await notifyMatchEmails(s.id, pid);
    if (m) out.matchSharing = { matchId: m.id, youOptedIn: m.submission_a_id === s.id ? m.share_a_opt_in : m.share_b_opt_in, twinOptedIn: m.submission_a_id === s.id ? m.share_b_opt_in : m.share_a_opt_in, bothOptedIn: m.share_a_opt_in && m.share_b_opt_in };
    const { data: p } = pid ? await sb.from('submissions').select('country,birth_year,own_zodiac,own_listening_time,own_spotify_joined,uploaded_image_path,extracted_card_country,extracted_card_age,extracted_card_zodiac,extracted_card_listening_time,extracted_card_joined_spotify,instagram_username,tiktok_username,snapchat_username,x_username').eq('id', pid).single() : { data: null };
    const partnerCard = p?.uploaded_image_path ? await sb.storage.from(BUCKET).createSignedUrl(p.uploaded_image_path, 600) : null;
    if (p) { const l: { name: string; user: string; url: string }[] = [];
      for (const [n, k, f] of [['Instagram', 'instagram', 'instagram_username'], ['TikTok', 'tiktok', 'tiktok_username'], ['X', 'x', 'x_username'], ['Snapchat', 'snapchat', 'snapchat_username']] as const)
        if (p[f]) l.push({ name: n, user: p[f], url: socialUrl(k, p[f]) });
      out.partner = { country: p.country, birthYear: p.birth_year, zodiac: p.own_zodiac, listening: p.own_listening_time, joinedSpotify: p.own_spotify_joined, socials: l };
      out.partnerCard = { country: p.extracted_card_country, age: p.extracted_card_age, zodiac: p.extracted_card_zodiac, listening: p.extracted_card_listening_time, joinedSpotify: p.extracted_card_joined_spotify };
      out.partnerCardUrl = partnerCard?.data?.signedUrl ?? null;
    }
  }
  const response = NextResponse.json(out);
  response.cookies.set(STATUS_COOKIE, token as string, STATUS_COOKIE_OPTIONS);
  return response;
}
export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Request rejected.' }, { status: 403 });
  if (limited(ipOf(req), 'del', 10)) return NextResponse.json({ error: 'Too many deletion requests, try later.' }, { status: 429 });
  if (bodyTooLarge(req, 2_000)) return NextResponse.json({ error: 'Request is too large.' }, { status: 413 });
  const { token } = await req.json().catch(() => ({}));
  const s = await me(token); if (!s) return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  const sb = db();
  const { data: m } = await sb.from('matches').select('submission_a_id,submission_b_id').or(`submission_a_id.eq.${s.id},submission_b_id.eq.${s.id}`);
  for (const x of m ?? []) { const pid = x.submission_a_id === s.id ? x.submission_b_id : x.submission_a_id;
    await sb.from('submissions').update({ matching_status: 'pending', updated_at: new Date().toISOString() }).eq('id', pid).eq('matching_status', 'matched'); }
  if (s.uploaded_image_path) await sb.storage.from(BUCKET).remove([s.uploaded_image_path]);
  await sb.from('submissions').delete().eq('id', s.id); // cascades match rows; row gone so it can never match again
  const response = NextResponse.json({ ok: true });
  if ((await cookies()).get(STATUS_COOKIE)?.value === token) {
    response.cookies.set(STATUS_COOKIE, '', { ...STATUS_COOKIE_OPTIONS, maxAge: 0 });
  }
  return response;
}
