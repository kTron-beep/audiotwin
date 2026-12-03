'use client';

import { useState } from 'react';

export default function InviteShare() {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = `${window.location.origin}/find`;
    const data = { title: 'Find your Audio Twin', text: 'Spotify gave you an Audio Twin card. Find the person behind yours ✨', url };
    if (navigator.share) {
      try { await navigator.share(data); } catch { /* User dismissed the share sheet. */ }
      return;
    }
    try { await navigator.clipboard.writeText(`${data.text} ${url}`); setCopied(true); }
    catch { window.prompt('Copy your public invite link', url); }
  }
  return <section className="page invite-section"><div className="invite-card"><div><span className="page-label">Send out a twin signal</span><h2>Know someone with a Wrapped card?</h2><p>Invite them to find the person behind it.</p></div><button className="btn" onClick={share}>Share the search ↗</button>{copied && <span className="invite-copied" role="status">Invite copied</span>}</div></section>;
}
