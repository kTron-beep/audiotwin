import { describe, it, expect } from 'vitest';
import { findMatch, Sub, socialUrl } from './matching';
const Y = 2026;
const mk = (id: string, by: number, country: string, card: Sub['card'], o: Partial<Sub> = {}): Sub =>
  ({ id, birthYear: by, country, card, extractionConfidence: 0.95, status: 'pending', ...o });
const alice = mk('alice', 2005, 'Gambia', { country: 'United States', age: 21 });
const david = mk('david', 2005, 'United States', { country: 'Gambia', age: 21 });
describe('matching', () => {
  it('reciprocal + delayed match', () => {
    expect(findMatch(alice, [], Y).kind).toBe('pending');
    expect(findMatch(david, [alice], Y)).toMatchObject({ kind: 'match', partnerId: 'alice' });
  });
  it('unrelated cards not matched', () => {
    const eve = mk('eve', 1990, 'France', { country: 'Japan', age: 30 });
    expect(findMatch(eve, [alice], Y).kind).toBe('pending');
  });
  it('one-way description is not enough', () => {
    const bob = mk('bob', 2005, 'United States', { country: 'Brazil', age: 21 });
    expect(findMatch(bob, [alice], Y).kind).toBe('pending');
  });
  it('ambiguity stays unmatched', () => {
    const d2 = mk('d2', 2005, 'United States', { country: 'Gambia', age: 21 });
    expect(findMatch(alice, [david, d2], Y).kind).toBe('needs_verification');
  });
  it('zodiac mismatch rejects when known', () => {
    const a = mk('a', 2005, 'Gambia', { country: 'United States', age: 21, zodiac: 'Scorpio' });
    const d = mk('d', 2005, 'United States', { country: 'Gambia', age: 21 }, { ownZodiac: 'Leo' });
    expect(findMatch(a, [d], Y).kind).toBe('pending');
  });
  it('low extraction confidence needs review', () => {
    expect(findMatch({ ...david, extractionConfidence: 0.4 }, [alice], Y).kind).toBe('needs_review');
  });
  it('deleted excluded', () => {
    expect(findMatch(david, [{ ...alice, status: 'deleted' }], Y).kind).toBe('pending');
  });
  it('social urls', () => expect(socialUrl('tiktok', '@ab')).toBe('https://tiktok.com/@ab'));
});
