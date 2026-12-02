'use client';
import { useEffect, useState } from 'react';
export default function Status({ params }: { params: { token: string } }) {
  const [d, setD] = useState<any>(null), [miss, setMiss] = useState(false), [gone, setGone] = useState(false);
  const call = (method: string) => fetch('/api/status', { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: params.token }) });
  useEffect(() => { call('POST').then(async r => r.ok ? setD(await r.json()) : setMiss(true)).catch(() => setMiss(true)); }, []);
  async function del() { if (confirm('Delete your entry, card and socials permanently?')) { const r = await call('DELETE'); if (r.ok) setGone(true); } }
  if (gone) return <main><h1>Deleted.</h1><p>Your entry, image and details have been removed.</p><a className="btn alt" href="/">Home</a></main>;
  if (miss) return <main><h1>Not found</h1><p>This link is invalid or the entry was deleted.</p></main>;
  if (!d) return <main><p className="pulse">Loading…</p></main>;
  const m = d.status === 'matched' && d.partner;
  return <main>
    {m ? <div className="reveal"><p className="label">IT’S A MATCH</p><h1>YOUR AUDIO TWIN HAS BEEN FOUND!</h1>
      <div className="card glow"><b>Based in {d.partner.country}</b>
        {d.partner.socials.map((s: any) => <p key={s.name}><a className="btn" href={s.url} target="_blank" rel="noopener noreferrer">{s.name} · @{s.user}</a></p>)}</div>
      <button className="btn alt" onClick={() => navigator.share?.({ title: 'I found my Audio Twin!', url: location.origin }).catch(() => {})}>Share (no private details)</button></div>
    : <div><p className="label">{d.status === 'needs_verification' ? 'NEEDS VERIFICATION' : 'IN THE SYSTEM'}</p><h1>Your twin is somewhere out there.</h1>
      <p>Your card is in the system. When your other half joins, we’ll connect you.{d.status === 'needs_verification' && ' Several people could fit, so we’re holding off until it’s unambiguous.'}</p>
      <p className="pulse">Bookmark this page and check back. We don’t send notifications.</p></div>}
    {d.cardUrl && <div className="card"><p className="label">YOUR CARD</p><img className="cardimg" src={d.cardUrl} alt="Your uploaded card" style={{ maxHeight: 360 }} />
      <small>Looking for: {d.card.country}, age {d.card.age}</small></div>}
    <button className="btn danger" onClick={del}>Delete my entry</button>
  </main>;
}
