import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { db, BUCKET } from '@/lib/db';
import { limited, ipOf, sniff, normCountry, normZodiac, normListening } from '@/lib/util';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
const PROMPT = `This is a Spotify Wrapped "Audio Twin" card. Return ONLY JSON: {"country":string|null (if the card shows only a city, give the country that city is in),"age":number|null,"zodiac":string|null,"listening":string|null,"confidence":number 0-1}. Use null for anything not clearly visible. Do not guess.`;
export async function POST(req: Request) {
  if (limited(ipOf(req), 'x', 15)) return NextResponse.json({ error: 'Too many uploads, try later.' }, { status: 429 });
  const f = (await req.formData()).get('file');
  if (!(f instanceof File)) return NextResponse.json({ error: 'No file.' }, { status: 400 });
  if (f.size > 4_000_000 || f.size < 1000) return NextResponse.json({ error: 'Image must be under 4 MB.' }, { status: 400 });
  const buf = new Uint8Array(await f.arrayBuffer()); const ext = sniff(buf);
  if (!ext) return NextResponse.json({ error: 'Use a JPG, PNG or WebP image.' }, { status: 400 });
  const path = `${randomUUID()}.${ext}`;
  const up = await db().storage.from(BUCKET).upload(path, buf, { contentType: `image/${ext === 'jpg' ? 'jpeg' : ext}` });
  if (up.error) { console.error('upload', up.error.message); return NextResponse.json({ error: 'Upload failed.' }, { status: 500 }); }
  let card = { country: null as string | null, age: null as number | null, zodiac: null as string | null, listening: null as string | null }, confidence = 0;
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST',
        headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-6', max_tokens: 300, messages: [{ role: 'user', content: [
          { type: 'image', source: { type: 'base64', media_type: `image/${ext === 'jpg' ? 'jpeg' : ext}`, data: Buffer.from(buf).toString('base64') } },
          { type: 'text', text: PROMPT }] }] }) });
      const j = await r.json(); const t: string = j.content?.[0]?.text ?? '';
      const p = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
      card = { country: normCountry(p.country), age: Number.isInteger(p.age) && p.age >= 10 && p.age <= 100 ? p.age : null, zodiac: normZodiac(p.zodiac), listening: normListening(p.listening) };
      confidence = Math.min(1, Math.max(0, Number(p.confidence) || 0));
    } catch (e) { console.error('extract failed', (e as Error).message); }
  }
  return NextResponse.json({ path, card, confidence });
}
