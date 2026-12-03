import { db } from './db';
import { findMatch, Sub } from './matching';
import { notifyMatchEmails } from './notify-match';
type Row = Record<string, any>;
const toSub = (r: Row): Sub => ({ id: r.id, birthYear: r.birth_year, country: r.country, ownZodiac: r.own_zodiac, ownListening: r.own_listening_time, ownSpotifyJoined: r.own_spotify_joined,
  card: { country: r.extracted_card_country, age: r.extracted_card_age, zodiac: r.extracted_card_zodiac, listening: r.extracted_card_listening_time, joinedSpotify: r.extracted_card_joined_spotify },
  extractionConfidence: r.extraction_confidence, status: r.matching_status === 'needs_verification' ? 'pending' : r.matching_status });
/** Server-side matching; also usable for reruns. */
export async function runMatching(id: string) {
  const sb = db();
  const { data: rows } = await sb.from('submissions').select('*').in('matching_status', ['pending', 'needs_verification']).limit(5000);
  const me = rows?.find(r => r.id === id); if (!me || !rows) return;
  const r = findMatch(toSub(me), rows.map(toSub));
  if (r.kind === 'match') {
    const { data } = await sb.rpc('create_match', { a: id, b: r.partnerId, score: r.score });
    if (data) {
      await notifyMatchEmails(id, r.partnerId);
      return;
    }
  }
  const status = r.kind === 'needs_verification' ? 'needs_verification' : 'pending';
  await sb.from('submissions').update({ matching_status: status, updated_at: new Date().toISOString() }).eq('id', id).neq('matching_status', 'matched');
}
