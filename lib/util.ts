export const countries: string[] = (() => {
  const dn = new Intl.DisplayNames(['en'], { type: 'region' });
  const out: string[] = [];
  for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) {
    const c = String.fromCharCode(a, b); const n = dn.of(c);
    if (n && n !== c && !/Unknown/.test(n)) out.push(n);
  }
  return [...new Set(out)].sort();
})();
const key = (s: string) => s.toLowerCase().replace(/^the /, '').replace(/[^a-z]/g, '');
const ALIAS: Record<string, string> = { usa: 'United States', us: 'United States', uk: 'United Kingdom', england: 'United Kingdom', uae: 'United Arab Emirates', thegambia: 'Gambia' };
export function normCountry(s?: string | null): string | null {
  if (!s) return null; const k = key(s);
  if (ALIAS[k]) return ALIAS[k];
  return countries.find(c => key(c) === k) ?? null;
}
const Z = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
export const normZodiac = (s?: string | null) => Z.find(z => s && s.toLowerCase().includes(z.toLowerCase())) ?? null;
export const normListening = (s?: string | null) => s ? s.trim().replace(/\s+/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase()).slice(0, 40) : null;
export const normUser = (s?: string | null) => (s ?? '').trim().replace(/^@/, '');
export const USER_RE = /^[A-Za-z0-9._]{1,30}$/;
const hits = new Map<string, number[]>();
export function limited(ip: string, bucket: string, max: number, windowMs = 3600_000) {
  const k = bucket + ip, now = Date.now();
  const arr = (hits.get(k) ?? []).filter(t => now - t < windowMs);
  arr.push(now); hits.set(k, arr); return arr.length > max; // per-instance; use Upstash/Redis for multi-instance
}
export const ipOf = (r: Request) => r.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown';
export const sniff = (b: Uint8Array): 'jpg' | 'png' | 'webp' | null =>
  b[0] === 0xff && b[1] === 0xd8 ? 'jpg' : b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e ? 'png'
  : b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45 ? 'webp' : null;
