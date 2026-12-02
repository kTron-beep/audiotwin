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
  const [visitors, joins] = await Promise.all([
    db().from('site_visitors').select('visitor_hash', { count: 'exact', head: true }),
    db().from('submissions').select('id', { count: 'exact', head: true }).gte('created_at', since),
  ]);
  if (visitors.error || joins.error) return null;
  return { totalVisitors: visitors.count ?? 0, joinedLast10Minutes: joins.count ?? 0 };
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
    ? NextResponse.json(stats, { headers: noStore })
    : NextResponse.json({ error: 'Stats are temporarily unavailable.' }, { status: 503, headers: noStore });

  if (!existingId) {
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    response.headers.append('Set-Cookie', `${visitorCookie}=${id}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${secure}`);
  }
  return response;
}
