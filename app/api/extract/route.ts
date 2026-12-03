import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { db, BUCKET } from '@/lib/db';
import { limited, ipOf, sniff, normCountry, normZodiac, normListening } from '@/lib/util';
import { bodyTooLarge, sameOrigin } from '@/lib/security';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';

const PROMPT = `Read this Spotify Wrapped Audio Twin card. Return the printed twin details only. Never guess. If a field is absent or unclear, return null. For country, return the country shown, or identify the country if the card shows only a city. Return age as a whole number. For listening time, preserve the card's wording. Give confidence as a number from 0 to 1 describing how clearly the card can be read.`;
const schema = {
  type: 'object',
  properties: {
    country: { type: ['string', 'null'] },
    age: { type: ['integer', 'null'] },
    zodiac: { type: ['string', 'null'] },
    listening: { type: ['string', 'null'] },
    confidence: { type: 'number' },
  },
  required: ['country', 'age', 'zodiac', 'listening', 'confidence'],
};

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Request rejected.' }, { status: 403 });
  if (limited(ipOf(req), 'x', 15)) return NextResponse.json({ error: 'Too many uploads, try later.' }, { status: 429 });
  if (bodyTooLarge(req, 4_100_000)) return NextResponse.json({ error: 'Image must be under 4 MB.' }, { status: 413 });
  if (!process.env.GEMINI_API_KEY) return NextResponse.json({ error: 'Automatic card reading is not configured yet. You can enter the card details manually.' }, { status: 503 });
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return NextResponse.json({ error: 'Image storage is not configured. You can enter the card details manually.' }, { status: 503 });
  let form: FormData;
  try { form = await req.formData(); } catch { return NextResponse.json({ error: 'Choose a screenshot to upload.' }, { status: 400 }); }
  const f = form.get('file');
  if (!(f instanceof File)) return NextResponse.json({ error: 'Choose a screenshot to upload.' }, { status: 400 });
  if (f.size > 4_000_000 || f.size < 1000) return NextResponse.json({ error: 'Image must be between 1 KB and 4 MB.' }, { status: 400 });
  const buf = new Uint8Array(await f.arrayBuffer()); const ext = sniff(buf);
  if (!ext) return NextResponse.json({ error: 'Use a JPG, PNG or WebP image.' }, { status: 400 });
  const mimeType = `image/${ext === 'jpg' ? 'jpeg' : ext}`;
  // Use the stable Gemini API model by default. Preview/experimental models can
  // be unavailable to newly-created API keys even when the key itself is valid.
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
  let p: any;
  try {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY, 'Api-Revision': '2026-05-20', 'content-type': 'application/json' },
      body: JSON.stringify({
        model,
        store: false,
        input: [
          { type: 'text', text: PROMPT },
          { type: 'image', data: Buffer.from(buf).toString('base64'), mime_type: mimeType },
        ],
        response_format: { type: 'text', mime_type: 'application/json', schema },
      }),
    });
    if (!response.ok) {
      const errorBody = await response.json().catch(() => null);
      const providerMessage = typeof errorBody?.error?.message === 'string' ? errorBody.error.message.slice(0, 400) : 'No provider detail returned';
      console.error('Gemini extraction request rejected', { status: response.status, message: providerMessage });
      if (response.status === 401 || response.status === 403) {
        return NextResponse.json({ error: 'Gemini could not authenticate. Check the GEMINI_API_KEY in your server settings, or enter the twin card details manually below.' }, { status: 502 });
      }
      if (response.status === 429) {
        return NextResponse.json({ error: 'Gemini has reached its current request limit. Enter the twin card details manually below, or try the screenshot again later.' }, { status: 503 });
      }
      if (response.status >= 500) {
        return NextResponse.json({ error: 'Gemini is temporarily unavailable. Enter the twin card details manually below, or try again later.' }, { status: 503 });
      }
      return NextResponse.json({ error: 'Gemini could not process the screenshot. Your twin card fields are ready below for manual entry.' }, { status: 502 });
    }
    const result = await response.json();
    // Interactions returns generated content as output items. Accept its text
    // parts directly and retain output_text compatibility for SDK/API variants.
    const outputText = typeof result.output_text === 'string'
      ? result.output_text
      : Array.isArray(result.output)
        ? result.output.flatMap((item: any) => Array.isArray(item.content) ? item.content : [])
            .filter((part: any) => typeof part.text === 'string')
            .map((part: any) => part.text)
            .join('')
        : '';
    p = JSON.parse(outputText);
    if (!p || typeof p !== 'object' || Array.isArray(p)) throw new Error('Invalid extraction response');
  } catch (e) {
    console.error('Gemini extraction failed', (e as Error).message);
    return NextResponse.json({ error: 'Gemini could not return the twin-card details this time. Type them into the fields below; the screenshot is optional.' }, { status: 502 });
  }

  const card = {
    country: normCountry(p.country),
    age: Number.isInteger(p.age) && p.age >= 10 && p.age <= 100 ? p.age : null,
    zodiac: normZodiac(p.zodiac),
    listening: normListening(p.listening),
  };
  const needsManualReview = !card.country || card.age === null;
  const confidence = Math.min(1, Math.max(0, Number(p.confidence) || 0));
  const path = `${randomUUID()}.${ext}`;
  const up = await db().storage.from(BUCKET).upload(path, buf, { contentType: mimeType });
  if (up.error) { console.error('image upload', up.error.message); return NextResponse.json({ error: 'The card was read, but the image could not be saved. Please try again or continue without the image.' }, { status: 500 }); }
  return NextResponse.json({ path, card, confidence, needsManualReview });
}
