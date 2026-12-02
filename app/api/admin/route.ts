import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
export const dynamic = 'force-dynamic';
export async function GET(req: Request) { // no socials, no images: operational view only
  const k = process.env.ADMIN_KEY;
  if (!k || k.length < 20 || req.headers.get('authorization') !== `Bearer ${k}`) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data } = await db().from('submissions').select('id,matching_status,country,extracted_card_country,extracted_card_age,extraction_confidence,created_at').neq('matching_status', 'matched').order('created_at', { ascending: false }).limit(200);
  return NextResponse.json({ pending: data });
}
