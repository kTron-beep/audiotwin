import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { db, BUCKET } from '@/lib/db';
import { limited, ipOf, sniff } from '@/lib/util';
import { bodyTooLarge, sameOrigin } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// OCR happens in the visitor's browser. This endpoint only validates and stores
// the optional screenshot in the existing private Supabase bucket.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Request rejected.' }, { status: 403 });
  if (limited(ipOf(req), 'x', 15)) return NextResponse.json({ error: 'Too many uploads, try later.' }, { status: 429 });
  if (bodyTooLarge(req, 4_100_000)) return NextResponse.json({ error: 'Image must be under 4 MB.' }, { status: 413 });
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: 'Image storage is not configured. You can enter the card details manually.' }, { status: 503 });
  }

  let form: FormData;
  try { form = await req.formData(); } catch { return NextResponse.json({ error: 'Choose a screenshot to upload.' }, { status: 400 }); }
  const file = form.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'Choose a screenshot to upload.' }, { status: 400 });
  if (file.size > 4_000_000 || file.size < 1000) return NextResponse.json({ error: 'Image must be between 1 KB and 4 MB.' }, { status: 400 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const extension = sniff(bytes);
  if (!extension) return NextResponse.json({ error: 'Use a JPG, PNG or WebP image.' }, { status: 400 });
  const contentType = `image/${extension === 'jpg' ? 'jpeg' : extension}`;
  const path = `${randomUUID()}.${extension}`;
  const { error } = await db().storage.from(BUCKET).upload(path, bytes, { contentType });
  if (error) {
    console.error('image upload', error.message);
    return NextResponse.json({ error: 'The screenshot could not be saved. Please try again or continue without it.' }, { status: 500 });
  }
  return NextResponse.json({ path });
}
