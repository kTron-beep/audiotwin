import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashToken } from '@/lib/matching';
import { bodyTooLarge, sameOrigin } from '@/lib/security';
import { ipOf, limited } from '@/lib/util';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Request rejected.' }, { status: 403 });
  if (limited(ipOf(req), 'status-share-optin', 20)) return NextResponse.json({ error: 'Slow down.' }, { status: 429 });
  if (bodyTooLarge(req, 2_000)) return NextResponse.json({ error: 'Request is too large.' }, { status: 413 });
  const body = await req.json().catch(() => ({}));
  if (typeof body.token !== 'string' || body.token.length < 40 || body.token.length > 64 || typeof body.optedIn !== 'boolean')
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  const sb = db();
  const { data: person } = await sb.from('submissions').select('id,matching_status').eq('private_access_token_hash', await hashToken(body.token)).neq('matching_status', 'deleted').maybeSingle();
  if (!person || person.matching_status !== 'matched') return NextResponse.json({ error: 'Match not found.' }, { status: 404 });
  const { data: match } = await sb.from('matches').select('id,submission_a_id,submission_b_id,share_a_opt_in,share_b_opt_in').eq('status', 'confirmed').or(`submission_a_id.eq.${person.id},submission_b_id.eq.${person.id}`).maybeSingle();
  if (!match) return NextResponse.json({ error: 'Match not found.' }, { status: 404 });
  const column = match.submission_a_id === person.id ? 'share_a_opt_in' : 'share_b_opt_in';
  const { data: updated, error } = await sb.from('matches').update({ [column]: body.optedIn }).eq('id', match.id).eq('status', 'confirmed').select('share_a_opt_in,share_b_opt_in').single();
  if (error || !updated) return NextResponse.json({ error: 'Could not update sharing preference.' }, { status: 503 });
  return NextResponse.json({ youOptedIn: column === 'share_a_opt_in' ? updated.share_a_opt_in : updated.share_b_opt_in, twinOptedIn: column === 'share_a_opt_in' ? updated.share_b_opt_in : updated.share_a_opt_in, bothOptedIn: updated.share_a_opt_in && updated.share_b_opt_in });
}
