import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashToken, newToken } from '@/lib/matching';
import { runMatching } from '@/lib/runmatching';
import { limited, ipOf, normCountry, normZodiac, normListening, normUser, USER_RE } from '@/lib/util';
import { bodyTooLarge, sameOrigin } from '@/lib/security';
import { STATUS_COOKIE, STATUS_COOKIE_OPTIONS } from '@/lib/status-cookie';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
const bad = (m: string, s = 400) => NextResponse.json({ error: m }, { status: s });
export async function POST(req: Request) {
  if (!sameOrigin(req)) return bad('Request rejected.', 403);
  if (limited(ipOf(req), 's', 5)) return bad('Too many submissions, try later.', 429);
  if (bodyTooLarge(req, 32_000)) return bad('Request is too large.', 413);
  let b: any; try { b = await req.json(); } catch { return bad('Invalid request.'); }
  if (b.consent !== true || b.confirmed !== true) return bad('Please confirm the card details and accept the consent.');
  const year = new Date().getFullYear();
  const by = Number(b.birthYear), country = normCountry(b.country), cc = normCountry(b.card?.country), age = Number(b.card?.age);
  if (!Number.isInteger(by) || by < year - 100 || by > year - 13) return bad('Enter a valid birth year.');
  if (!country || !cc) return bad('Choose your country and the card’s country.');
  if (!Number.isInteger(age) || age < 10 || age > 100) return bad('Enter the age shown on the card.');
  const joinedSpotify = typeof b.card?.joinedSpotify === 'string' ? b.card.joinedSpotify.trim().replace(/\s+/g, ' ') : '';
  const joinDatePattern = /^(January|February|March|April|May|June|July|August|September|October|November|December) (20\d{2})$/i;
  const targetJoinDate = joinedSpotify.match(joinDatePattern);
  if (!targetJoinDate || Number(targetJoinDate[2]) < 2006 || Number(targetJoinDate[2]) > year) return bad('Select the month and year shown for when your twin joined Spotify.');
  const ownSpotifyJoined = typeof b.ownSpotifyJoined === 'string' ? b.ownSpotifyJoined.trim().replace(/\s+/g, ' ') : '';
  const ownJoinDate = ownSpotifyJoined ? ownSpotifyJoined.match(joinDatePattern) : null;
  if (ownSpotifyJoined && (!ownJoinDate || Number(ownJoinDate[2]) < 2006 || Number(ownJoinDate[2]) > year)) return bad('Choose a valid month and year for your Spotify join date, or leave it blank.');
  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
  if (email.length > 254 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return bad('Enter a valid email address or leave it blank.');
  if (email && (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL)) return bad('Match email is not set up yet. Leave the optional email blank or try again later.', 503);
  const imagePath = b.path == null || b.path === '' ? null : b.path;
  if (imagePath !== null && (typeof imagePath !== 'string' || !/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(imagePath))) return bad('The uploaded image is invalid. Please upload it again or continue without an image.');
  const socials: Record<string, string | null> = {};
  for (const k of ['instagram', 'tiktok', 'snapchat', 'x']) { const v = normUser(b[k]); if (v && !USER_RE.test(v)) return bad(`Invalid ${k} username.`); socials[k] = v || null; }
  if (!socials.instagram) return bad('Instagram username is required.');
  const sb = db();
  const dup = await sb.from('submissions').select('id').ilike('instagram_username', socials.instagram).neq('matching_status', 'deleted').limit(1);
  if (dup.data?.length) return bad('This Instagram username already has an active entry.', 409);
  const token = newToken();
  const ins = await sb.from('submissions').insert({ birth_year: by, country, email: email || null, own_zodiac: normZodiac(b.ownZodiac), own_listening_time: normListening(b.ownListening), own_spotify_joined: ownSpotifyJoined || null,
    instagram_username: socials.instagram, tiktok_username: socials.tiktok, snapchat_username: socials.snapchat, x_username: socials.x,
    uploaded_image_path: imagePath, extracted_card_country: cc, extracted_card_age: age, extracted_card_zodiac: normZodiac(b.card?.zodiac),
    extracted_card_listening_time: normListening(b.card?.listening), extracted_card_joined_spotify: joinedSpotify || null,
    extraction_confidence: 0.95, // user explicitly confirmed values
    private_access_token_hash: await hashToken(token), consent_timestamp: new Date().toISOString() }).select('*').single();
  if (ins.error || !ins.data) { console.error('insert', ins.error?.message); return bad('Could not save your entry.', 500); }
  try { await runMatching(ins.data.id); } catch (e) { console.error('matching', (e as Error).message); }
  const response = NextResponse.json({ token });
  response.cookies.set(STATUS_COOKIE, token, STATUS_COOKIE_OPTIONS);
  return response;
}
