import { db } from './db';
import { socialUrl } from './matching';

type Person = {
  id: string;
  email: string | null;
  match_email_sent_at: string | null;
  match_email_claimed_at: string | null;
  country: string;
  birth_year: number;
  instagram_username: string | null;
  tiktok_username: string | null;
  snapchat_username: string | null;
  x_username: string | null;
};

export type MatchEmailResult = { optedIn: number; delivered: number; retryable: number; providerRejected: boolean; configurationMissing: boolean };

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Sends a private reciprocal-match email to each person who opted in. */
export async function notifyMatchEmails(firstId: string, secondId: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  const result: MatchEmailResult = { optedIn: 0, delivered: 0, retryable: 0, providerRejected: false, configurationMissing: false };
  if (!apiKey || !from) {
    result.configurationMissing = true;
    console.error('Match email configuration missing', { apiKey: Boolean(apiKey), from: Boolean(from) });
    return result;
  }

  const { data, error } = await db().from('submissions')
    .select('id,email,match_email_sent_at,match_email_claimed_at,country,birth_year,instagram_username,tiktok_username,snapchat_username,x_username')
    .in('id', [firstId, secondId]);
  if (error || !data || data.length !== 2) {
    console.error('Could not load recipients for match email');
    result.retryable = 1;
    return result;
  }
  const people = data as Person[];
  await Promise.all(people.map(async person => {
    const partner = people.find(other => other.id !== person.id);
    if (!person.email || !partner) return;
    result.optedIn += 1;
    if (person.match_email_sent_at) { result.delivered += 1; return; }
    const claimedAt = new Date().toISOString();
    const staleBefore = new Date(Date.now() - 5 * 60_000).toISOString();
    const { data: claim } = await db().from('submissions')
      .update({ match_email_claimed_at: claimedAt })
      .eq('id', person.id).is('match_email_sent_at', null)
      .or(`match_email_claimed_at.is.null,match_email_claimed_at.lt.${staleBefore}`)
      .select('id').maybeSingle();
    if (!claim) {
      result.retryable += 1;
      return;
    }
    const releaseClaim = () => db().from('submissions').update({ match_email_claimed_at: null })
      .eq('id', person.id).eq('match_email_claimed_at', claimedAt);
    const handles: { name: string; user: string; url: string }[] = [];
    for (const [name, key, field] of [
      ['Instagram', 'instagram', 'instagram_username'],
      ['TikTok', 'tiktok', 'tiktok_username'],
      ['Snapchat', 'snapchat', 'snapchat_username'],
      ['X', 'x', 'x_username'],
    ] as const) {
      const user = partner[field];
      if (user) handles.push({ name, user, url: socialUrl(key, user) });
    }
    const linksText = handles.map(h => `${h.name}: @${h.user} — ${h.url}`).join('\n');
    const linksHtml = handles.map(h => `<li><a href="${h.url}">${h.name}: @${escapeHtml(h.user)}</a></li>`).join('');
    const body = JSON.stringify({
          from,
          to: [person.email],
          subject: 'Your Audio Twin has been found 🎧',
          text: `It’s a match! Your Audio Twin is in ${partner.country} (born ${partner.birth_year}).\n\nTheir shared social links:\n${linksText}\n\nRevisit the private status link you saved when you joined to see the full match.`,
          html: `<div style="margin:0;background:#080808;color:#fff;padding:36px 20px;font-family:Arial,sans-serif"><div style="max-width:520px;margin:auto;background:#121212;border:1px solid #263426;border-radius:20px;padding:32px"><p style="color:#1ed760;text-transform:uppercase;letter-spacing:2px;font-size:12px;font-weight:bold">Audio Twin · Match confirmed</p><h1 style="font-size:32px;margin:12px 0">It’s a match! 🎧</h1><p>Your Audio Twin is in <strong>${escapeHtml(partner.country)}</strong> (born ${partner.birth_year}). You both found each other through your Spotify Wrapped cards.</p><h2 style="font-size:18px;margin-top:28px">Say hello</h2><ul style="padding-left:20px;line-height:2">${linksHtml}</ul><p style="color:#aaa;font-size:13px;margin-top:28px">Your email address was not shared with your twin. This message was sent because you opted in to match notifications.</p></div></div>`,
        });
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': `audio-twin-match-${person.id}-${partner.id}` },
          body,
          signal: AbortSignal.timeout(3500),
        });
        if (!response.ok) {
          console.error('Resend rejected a match notification', { status: response.status });
          if ((response.status === 429 || response.status >= 500) && attempt === 0) { await new Promise(resolve => setTimeout(resolve, 350)); continue; }
          await releaseClaim();
          if (response.status === 429 || response.status >= 500) result.retryable += 1;
          else result.providerRejected = true;
          return;
        }
        const { error: updateError } = await db().from('submissions')
          .update({ match_email_sent_at: new Date().toISOString(), match_email_claimed_at: null })
          .eq('id', person.id).eq('match_email_claimed_at', claimedAt).is('match_email_sent_at', null);
        if (updateError) console.error('Could not record match email delivery');
        result.delivered += 1;
        return;
      } catch (error) {
        console.error('Match email delivery failed', error instanceof Error ? error.name : 'unknown');
        if (attempt === 0) { await new Promise(resolve => setTimeout(resolve, 350)); continue; }
        await releaseClaim();
        result.retryable += 1;
        return;
      }
    }
  }));
  return result;
}
