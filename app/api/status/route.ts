import { NextResponse } from 'next/server';
import { db, BUCKET } from '@/lib/db';
import { hashToken, socialUrl } from '@/lib/matching';
import { limited, ipOf } from '@/lib/util';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
async function me(token: unknown) {
  if (typeof token !== 'string' || token.length < 40 || token.length > 64) return null;
  const { data } = await db().from('submissions').select('*').eq('private_access_token_hash', await hashToken(token)).neq('matching_status', 'deleted').maybeSingle();
  return data;
}
export async function POST(req: Request) {
  if (limited(ipOf(req), 'st', 60)) return NextResponse.json({ error: 'Slow down.' }, { status: 429 });
  const { token } = await req.json().catch(() => ({}));
  const s = await me(token); if (!s) return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  const sb = db();
  const signed = await sb.storage.from(BUCKET).createSignedUrl(s.uploaded_image_path, 600);
  const out: any = { status: s.matching_status, cardUrl: signed.data?.signedUrl ?? null, card: { country: s.extracted_card_country, age: s.extracted_card_age, zodiac: s.extracted_card_zodiac, listening: s.extracted_card_listening_time } };
  if (s.matching_status === 'matched') {
    const { data: m } = await sb.from('matches').select('*').eq('status', 'confirmed').or(`submission_a_id.eq.${s.id},submission_b_id.eq.${s.id}`).maybeSingle();
    const pid = m && (m.submission_a_id === s.id ? m.submission_b_id : m.submission_a_id);
    const { data: p } = pid ? await sb.from('submissions').select('country,instagram_username,tiktok_username,snapchat_username,x_username').eq('id', pid).single() : { data: null };
    if (p) { const l: { name: string; user: string; url: string }[] = [];
      for (const [n, k, f] of [['Instagram', 'instagram', 'instagram_username'], ['TikTok', 'tiktok', 'tiktok_username'], ['X', 'x', 'x_username'], ['Snapchat', 'snapchat', 'snapchat_username']] as const)
        if (p[f]) l.push({ name: n, user: p[f], url: socialUrl(k, p[f]) });
      out.partner = { country: p.country, socials: l }; }
  }
  return NextResponse.json(out);
}
export async function DELETE(req: Request) {
  const { token } = await req.json().catch(() => ({}));
  const s = await me(token); if (!s) return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  const sb = db();
  const { data: m } = await sb.from('matches').select('*').or(`submission_a_id.eq.${s.id},submission_b_id.eq.${s.id}`);
  for (const x of m ?? []) { const pid = x.submission_a_id === s.id ? x.submission_b_id : x.submission_a_id;
    await sb.from('submissions').update({ matching_status: 'pending', updated_at: new Date().toISOString() }).eq('id', pid).eq('matching_status', 'matched'); }
  await sb.storage.from(BUCKET).remove([s.uploaded_image_path]);
  await sb.from('submissions').delete().eq('id', s.id); // cascades match rows; row gone so it can never match again
  return NextResponse.json({ ok: true });
}
