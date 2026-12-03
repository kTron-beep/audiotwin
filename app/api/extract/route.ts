import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { db, BUCKET } from '@/lib/db';
import { limited, ipOf, sniff, normCountry, normZodiac, normListening } from '@/lib/util';
import { bodyTooLarge, sameOrigin } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

function readCardDetails(lines: string[]) {
  const clean = lines.map(line => line.replace(/[|_]/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
  const allText = clean.join(' ');
  const afterLabel = (labels: RegExp) => {
    for (let i = 0; i < clean.length; i++) {
      const match = clean[i].match(labels);
      if (!match) continue;
      const rest = clean[i].slice(match.index! + match[0].length).replace(/^\s*[:\-–]?\s*/, '').trim();
      if (rest && !/^(usually listens|joined spotify|listening peak|star sign|age|located close to)$/i.test(rest)) return rest;
      if (clean[i + 1] && !/^(usually listens|joined spotify|listening peak|star sign|age|located close to)$/i.test(clean[i + 1])) return clean[i + 1];
    }
    return '';
  };
  const locationText = afterLabel(/located\s+(?:close|near)\s+to|country/i);
  const location = locationText.match(/(?:^|,\s*)([A-Z][\p{L}' -]+,\s*[A-Z][\p{L}' -]+)/u)?.[1] ?? locationText;
  const ageText = afterLabel(/\bage\b/i);
  const age = ageText.match(/\b(1[0-9]|[2-9][0-9]|100)\b/)?.[1]
    ?? allText.match(/\b(1[0-9]|[2-9][0-9]|100)\b/)?.[1]
    ?? '';
  const listeningOptions = ['early morning', 'early evening', 'late night', 'afternoon', 'morning', 'evening', 'night'];
  const listeningText = allText.toLowerCase().replace(/[^a-z\s]/g, ' ');
  const listening = listeningOptions.find(option => new RegExp(`\\b${option}\\b`).test(listeningText));
  // OCR boxes from the two lower columns can be returned out of visual order.
  // Only accept a month/year (or year) when the card actually mentions Spotify.
  const joinedSpotify = /joined\s+spotify/i.test(allText)
    ? allText.match(/\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+20\d{2}\b/i)?.[0]
      ?? allText.match(/\b20\d{2}\b/)?.[0]
      ?? null
    : null;
  return {
    country: normCountry(location),
    age: age ? Number(age) : null,
    zodiac: normZodiac(allText) ?? normZodiac(afterLabel(/star\s*sign|zodiac/i)),
    listening: listening ?? normListening(afterLabel(/usually\s+listens|listening\s+peak/i)),
    joinedSpotify,
  };
}

// OCR is run by the protected EasyOCR Python function. The image is then saved
// to the existing private Supabase bucket, as before.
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

  let card = { country: null as string | null, age: null as number | null, zodiac: null as string | null, listening: null as string | null, joinedSpotify: null as string | null };
  let ocrSucceeded = false;
  let ocrError: string | null = null;
  const internalKey = process.env.ADMIN_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (internalKey) {
    try {
      const ocrUrl = new URL('/api/easyocr', req.url);
      const ocrResponse = await fetch(ocrUrl, {
        method: 'POST',
        headers: { authorization: `Bearer ${internalKey}`, 'content-type': contentType },
        body: Buffer.from(bytes),
        signal: AbortSignal.timeout(240_000),
      });
      if (!ocrResponse.ok) {
        ocrError = `http_${ocrResponse.status}`;
        throw new Error(`EasyOCR returned ${ocrResponse.status}`);
      }
      const result = await ocrResponse.json();
      card = readCardDetails(Array.isArray(result.lines) ? result.lines.filter((line: unknown): line is string => typeof line === 'string') : []);
      ocrSucceeded = true;
    } catch (error) {
      if (!ocrError) ocrError = error instanceof DOMException && error.name === 'TimeoutError' ? 'timeout' : 'request_failed';
      console.error('EasyOCR request failed', error instanceof Error ? error.message : 'unknown');
    }
  } else ocrError = 'not_configured';

  const path = `${randomUUID()}.${extension}`;
  const { error } = await db().storage.from(BUCKET).upload(path, bytes, { contentType });
  if (error) {
    console.error('image upload', error.message);
    return NextResponse.json({ error: 'The screenshot could not be saved. Please try again or continue without it.' }, { status: 500 });
  }
  return NextResponse.json({ path, card, ocrSucceeded, ocrError, needsManualReview: !card.country || card.age === null });
}
