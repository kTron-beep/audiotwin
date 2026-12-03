export type Sub = {
  id: string; birthYear: number; country: string;
  ownZodiac?: string | null; ownListening?: string | null; ownSpotifyJoined?: string | null;
  card: { country?: string | null; age?: number | null; zodiac?: string | null; listening?: string | null; joinedSpotify?: string | null };
  extractionConfidence: number; status: string;
};
export const MIN_EXTRACTION = 0.7;
export const MIN_SCORE = 70;
export const AMBIGUITY_MARGIN = 15;

/** Does viewer's card plausibly describe target? 0 = reject. */
export function describes(viewer: Sub, target: Sub, year = new Date().getFullYear()): number {
  const c = viewer.card;
  if (!c.country || c.age == null) return 0;
  if (c.country.toLowerCase() !== target.country.toLowerCase()) return 0;
  const hi = year - target.birthYear, lo = hi - 1;
  let score = 40;
  if (c.age === hi || c.age === lo) score += 30;
  else if (Math.abs(c.age - hi) === 1 || Math.abs(c.age - lo) === 1) score += 10;
  else return 0;
  if (c.zodiac && target.ownZodiac) { if (c.zodiac !== target.ownZodiac) return 0; score += 15; }
  if (c.listening && target.ownListening && c.listening === target.ownListening) score += 15;
  if (c.joinedSpotify && target.ownSpotifyJoined) { if (c.joinedSpotify !== target.ownSpotifyJoined) return 0; score += 10; }
  return score;
}
export const pairScore = (a: Sub, b: Sub, y?: number) => Math.min(describes(a, b, y), describes(b, a, y));
type Cand = { sub: Sub; score: number };
const compatible = (s: Sub, pool: Sub[], y?: number): Cand[] =>
  pool.filter(p => p.id !== s.id && p.status === 'pending' && p.extractionConfidence >= MIN_EXTRACTION)
      .map(p => ({ sub: p, score: pairScore(s, p, y) }))
      .filter(c => c.score >= MIN_SCORE).sort((x, z) => z.score - x.score);
const clear = (c: Cand[]) => c.length === 1 || (c.length > 1 && c[0].score - c[1].score >= AMBIGUITY_MARGIN);
export type Result =
  | { kind: 'needs_review' } | { kind: 'pending' }
  | { kind: 'needs_verification' } | { kind: 'match'; partnerId: string; score: number };
/** Match only if mutual-best and unambiguous from BOTH sides. */
export function findMatch(s: Sub, pool: Sub[], y?: number): Result {
  if (s.extractionConfidence < MIN_EXTRACTION) return { kind: 'needs_review' };
  const mine = compatible(s, pool, y);
  if (!mine.length) return { kind: 'pending' };
  if (!clear(mine)) return { kind: 'needs_verification' };
  const best = mine[0];
  const theirs = compatible(best.sub, [...pool.filter(p => p.id !== s.id), s], y);
  if (!clear(theirs) || theirs[0].sub.id !== s.id) return { kind: 'needs_verification' };
  return { kind: 'match', partnerId: best.sub.id, score: best.score };
}
export const hashToken = async (t: string) =>
  Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))).toString('hex');
export const newToken = () => Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url');
export const socialUrl = (k: 'instagram'|'tiktok'|'x'|'snapchat', u: string) => {
  const n = u.trim().replace(/^@/, '');
  return { instagram: `https://instagram.com/${n}`, tiktok: `https://tiktok.com/@${n}`,
           x: `https://x.com/${n}`, snapchat: `https://snapchat.com/add/${n}` }[k];
};
