import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashToken } from '@/lib/matching';
import { ipOf, limited } from '@/lib/util';
import { sameOrigin } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const visitorCookie = 'at_visitor';
const noStore = { 'Cache-Control': 'no-store, max-age=0' };

async function readStats() {
  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  const [visitors, joins, matches, latest, latestSearch, submissions, countrySignals] = await Promise.all([
    db().from('site_visitors').select('visitor_hash', { count: 'exact', head: true }),
    db().from('submissions').select('id', { count: 'exact', head: true }).gte('created_at', since),
    db().from('matches').select('id', { count: 'exact', head: true }).eq('status', 'confirmed'),
    db().from('matches').select('submission_a_id,submission_b_id,matched_at').eq('status', 'confirmed').order('matched_at', { ascending: false }).limit(1).maybeSingle(),
    db().from('submissions').select('id,country,extracted_card_country').neq('matching_status', 'deleted').order('created_at', { ascending: false }).limit(1).maybeSingle(),
    db().from('submissions').select('id', { count: 'exact', head: true }).neq('matching_status', 'deleted'),
    db().rpc('public_country_signals'),
  ]);
  if (visitors.error || joins.error || matches.error || latest.error || latestSearch.error || submissions.error) return null;
  let latestMatch: { from: string; to: string } | null = null;
  if (latest.data) {
    const { data: people, error } = await db().from('submissions').select('id,country')
      .in('id', [latest.data.submission_a_id, latest.data.submission_b_id]);
    if (!error && people?.length === 2) latestMatch = {
      from: people[0].country,
      to: people[1].country,
    };
  }
  const playfulBounties = [120, 240, 420, 720, 1000];
  const bountySeed = latestSearch.data?.id.split('').reduce((sum: number, char: string) => sum + char.charCodeAt(0), 0) ?? 0;
  const searchSignal = latestSearch.data ? {
    from: latestSearch.data.country,
    to: latestSearch.data.extracted_card_country,
    bounty: playfulBounties[bountySeed % playfulBounties.length],
  } : null;
  return {
    totalVisitors: visitors.count ?? 0,
    joinedLast10Minutes: joins.count ?? 0,
    peopleMatched: (matches.count ?? 0) * 2,
    totalSearches: submissions.count ?? 0,
    countrySignals: (countrySignals.data ?? []).slice(0, 8).map((row: { country: string; search_count: number }) => ({ country: row.country, count: Number(row.search_count) })),
    latestMatch,
    latestSearch: searchSignal,
  };
}

function visitorId(req: Request) {
  const cookie = req.headers.get('cookie') ?? '';
  return cookie.match(/(?:^|;\s*)at_visitor=([A-Za-z0-9_-]{43})(?:;|$)/)?.[1] ?? null;
}

export async function GET(req: Request) {
  if (limited(ipOf(req), 'stats-read', 120, 60_000)) {
    return NextResponse.json({ error: 'Slow down.' }, { status: 429, headers: noStore });
  }
  const stats = await readStats();
  if (!stats) return NextResponse.json({ error: 'Stats are temporarily unavailable.' }, { status: 503, headers: noStore });
  return NextResponse.json(stats, { headers: noStore });
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Request rejected.' }, { status: 403, headers: noStore });
  if (limited(ipOf(req), 'stats-visit', 30, 60_000)) {
    return NextResponse.json({ error: 'Slow down.' }, { status: 429, headers: noStore });
  }

  const existingId = visitorId(req);
  const id = existingId ?? randomBytes(32).toString('base64url');
  const visitorHash = await hashToken(id);
  const { error } = await db().from('site_visitors').upsert(
    { visitor_hash: visitorHash, last_seen_at: new Date().toISOString() },
    { onConflict: 'visitor_hash' },
  );
  const stats = error ? null : await readStats();
  const response = stats
    ? NextResponse.json({ ...stats, visitorIncrement: existingId ? 0 : 1 }, { headers: noStore })
    : NextResponse.json({ error: 'Stats are temporarily unavailable.' }, { status: 503, headers: noStore });

  if (!existingId) {
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    response.headers.append('Set-Cookie', `${visitorCookie}=${id}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${secure}`);
  }
  return response;
}
