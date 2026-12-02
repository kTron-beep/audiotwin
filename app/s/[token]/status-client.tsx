'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';

type Person = { country: string; age?: number; birthYear?: number; zodiac?: string | null; listening?: string | null };
type StatusData = { status: string; cardUrl: string | null; createdAt: string; card: Person; viewer: Person; partner?: Person & { socials: {name:string;user:string;url:string}[] } };
function Details({ person }: { person?: Person }) {
  if (!person) return null;
  const age = person.age ? ` · ${person.age}` : person.birthYear ? ` · born ${person.birthYear}` : '';
  return <><strong>{person.country}{age}</strong><span className="profile-fields">{[person.zodiac,person.listening].filter(Boolean).join(' · ')}</span></>;
}
function Wave() { return <div className="status-wave" aria-hidden="true"><i className="wave"/><i className="wave" style={{height:38}}/><i className="wave" style={{height:22}}/><i className="wave" style={{height:33}}/><i className="wave" style={{height:16}}/></div>; }

export default function Status({ token }: { token: string }) {
  const [d, setD] = useState<StatusData | null>(null), [miss, setMiss] = useState(false), [gone, setGone] = useState(false), [copied, setCopied] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const call = (method: string) => fetch('/api/status', { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token }) });
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const load = async (initial = false) => {
      try {
        const response = await call('POST');
        if (!response.ok) { if (initial && active) setMiss(true); return; }
        const next: StatusData = await response.json();
        if (!active) return;
        if (next.status === 'matched') setCelebrate(true);
        setD(next);
        if (next.status !== 'matched' || !next.partner) timer = setTimeout(() => void load(), 15000);
      } catch { if (initial && active) setMiss(true); }
    };
    void load(true);
    return () => { active = false; clearTimeout(timer); };
  }, [token]);
  async function del() { if (confirm('Delete your entry, card image and social handles permanently?')) { const r = await call('DELETE'); if (r.ok) setGone(true); } }
  async function share() {
    const data = { title: 'Looking for my Audio Twin', text: 'Spotify gave me an Audio Twin card. Are you my match?', url: location.href };
    if (navigator.share) { try { await navigator.share(data); } catch { /* user cancelled */ } }
    else { await navigator.clipboard.writeText(`${data.text} ${data.url}`); setCopied(true); }
  }
  if (gone) return <main className="page"><div className="center-card"><span className="page-label">Entry deleted</span><h1 style={{fontSize:44,marginTop:14}}>Your search has been cleared.</h1><p className="lead" style={{margin:'0 auto 20px'}}>Your entry, uploaded card and details have been removed.</p><Link className="btn" href="/">Back home</Link></div></main>;
  if (miss) return <main className="page"><div className="center-card"><span className="page-label">Private status link</span><h1 style={{fontSize:44,marginTop:14}}>We couldn’t find this entry.</h1><p className="lead" style={{margin:'0 auto 20px'}}>This link may be invalid, or the entry has been deleted.</p><Link className="btn" href="/">Back home</Link></div></main>;
  if (!d) return <main className="page"><div className="center-card"><p className="page-label pulse">Checking your Audio Twin status…</p></div></main>;
  const matched = d.status === 'matched' && d.partner;
  const date = new Date(d.createdAt).toLocaleDateString('en', {month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
  return <main className="page status-layout">
    {matched ? <>
      <header className={`status-heading match-heading ${celebrate?'match-arrival':''}`}><div className="match-burst" aria-hidden="true"><span>♫</span>{Array.from({length:18},(_,i)=><i key={i} className={`confetti confetti-${i%6}`} style={{left:`${(i*37)%100}%`,animationDelay:`${(i%7)*70}ms`}}/>)}</div><span className="page-label"><i className="status-dot"/> Reciprocal match confirmed</span><h1><span className="match-highlight">It’s a match!</span></h1><p className="lead">You found the person Spotify said was your Audio Twin.</p></header>
      <section className="status-card reveal"><div className="status-pair">
        <article className="profile-tile"><span className="profile-kicker">You</span><Details person={d.viewer}/></article><Wave/>
        <article className="profile-tile"><span className="profile-kicker">Your Audio Twin</span><Details person={d.partner}/></article>
      </div>
      <div className="form-note" style={{marginTop:22}}>Your social handles were shared because you both submitted consent and the match is reciprocal.</div>
      {d.partner?.socials?.length ? <div style={{marginTop:22}}><h3>Your twin’s socials</h3><div className="social-list">{d.partner.socials.map(s=><a className="social-link" key={s.name} href={s.url} target="_blank" rel="noopener noreferrer">{s.name} · @{s.user} ↗</a>)}</div></div> : <p className="muted" style={{marginTop:22}}>Your twin hasn’t added a social handle yet.</p>}
      <button className="btn btn-secondary" onClick={share}>Share your match ↗</button></section>
      <section className="match-support reveal"><span className="page-label">Keep the good vibes going</span><h2>Buy Audio Twin a coffee?</h2><p className="small">Audio Twin stays free for everyone. If this match made your day, you can help cover hosting and keep the project growing.</p><a className="btn" href="https://www.paypal.com/ncp/payment/MVWXQ5JPTT7LJ" target="_blank" rel="noopener noreferrer">Buy me a coffee <span aria-hidden="true">↗</span></a><p className="field-hint">Completely optional—support never changes your match or access.</p></section>
    </> : <>
      <header className="status-heading"><span className="page-label"><i className="status-dot"/> {d.status==='needs_verification'?'Needs a closer look':'Waiting for your twin'}</span><h1>Your twin is out there.</h1><p className="lead">We’ve received your card. Now we’re waiting for your other half to find their way here.</p></header>
      {d.status==='needs_verification'&&<p className="form-note" style={{marginBottom:18}}>A few people could fit, so we’re holding your entry until there’s a clear reciprocal match.</p>}
      <section className="status-card"><div className="status-pair">
        <article className="profile-tile">{d.cardUrl?<img src={d.cardUrl} alt="Your submitted Audio Twin card" style={{width:'100%',maxHeight:180,objectFit:'contain',borderRadius:12}}/>:<div className="upload-icon" aria-hidden="true">♫</div>}<span className="profile-kicker">Your submitted card</span><Details person={d.card}/></article>
        <Wave/>
        <article className="profile-tile looking"><span className="upload-icon" aria-hidden="true">♫</span><span className="profile-kicker">Looking for</span><Details person={d.viewer}/></article>
      </div>
      <div className="status-meta"><div><span>Date joined</span><strong>{date}</strong></div><div><span>Matching status</span><strong className="match-highlight">{d.status==='needs_verification'?'Under review':'Waiting for your twin'}</strong></div><div><span>Private link</span><strong>Save this page</strong></div></div></section>
      <section className="share-panel"><div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:16,flexWrap:'wrap'}}><div><h3>Let your twin know you’re looking.</h3><p className="small" style={{margin:0}}>Share this page without exposing your private handles.</p></div><button className="btn" onClick={share}>Share this page ↗</button></div>
        {copied&&<p className="small" role="status" style={{marginTop:12}}>Link copied. Share it with your friends.</p>}
        <div className="share-preview"><span className="page-label">Audio Twin · Spotify Wrapped</span><p>I’m looking for my Audio Twin{d.viewer?.country?` in ${d.viewer.country}`:''}{d.viewer?.birthYear?` (born ${d.viewer.birthYear})`:''}.</p><span className="small">Could it be you? Check your Wrapped card and join the search.</span></div>
      </section>
    </>}
    <div style={{display:'flex',justifyContent:'center',gap:20,flexWrap:'wrap',marginTop:26}}><Link className="section-link" href="/faq">Questions about matching?</Link><button className="btn btn-danger" onClick={del}>Delete my entry</button></div>
  </main>;
}
