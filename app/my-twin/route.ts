import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { STATUS_COOKIE } from '@/lib/status-cookie';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const token = (await cookies()).get(STATUS_COOKIE)?.value;
  const destination = token && /^[A-Za-z0-9_-]{40,64}$/.test(token) ? `/s/${token}` : '/find';
  return NextResponse.redirect(new URL(destination, req.url));
}
