'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';

type Person = { country: string; age?: number; birthYear?: number; zodiac?: string | null; listening?: string | null; joinedSpotify?: string | null };
type StatusData = { status: string; cardUrl: string | null; partnerCardUrl?: string | null; createdAt: string; card: Person; viewer: Person; partnerCard?: Person; emailNotification?: { optedIn: number; delivered: number; retryable: number; providerRejected: boolean; configurationMissing: boolean }; matchSharing?: { matchId: string; youOptedIn: boolean; twinOptedIn: boolean; bothOptedIn: boolean }; partner?: Person & { socials: {name:string;user:string;url:string}[] } };
function Details({ person }: { person?: Person }) {
  if (!person) return null;
  const age = person.age ? ` · ${person.age}` : person.birthYear ? ` · born ${person.birthYear}` : '';
  return <><strong>{person.country}{age}</strong><span className="profile-fields">{[person.zodiac,person.listening,person.joinedSpotify && `Joined Spotify ${person.joinedSpotify}`].filter(Boolean).join(' · ')}</span></>;
}
function EvidenceDirection({ title, card, profile }: { title: string; card: Person; profile: Person }) {
  const nowYear = new Date().getUTCFullYear();
  const ageHigh = profile.birthYear ? nowYear - profile.birthYear : null;
  const ageLow = ageHigh === null ? null : ageHigh - 1;
  const ageMatches = card.age != null && ageHigh !== null && (card.age === ageHigh || card.age === ageLow);
  const rows = [
    { label: 'Country', cardValue: card.country, profileValue: profile.country, state: card.country && profile.country && card.country.toLowerCase() === profile.country.toLowerCase() ? 'match' : 'different' },
    { label: 'Age', cardValue: card.age == null ? 'Not listed' : String(card.age), profileValue: profile.birthYear ? `${ageLow}–${ageHigh} this year` : 'Not shared', state: ageMatches ? 'match' : 'different' },
    ...(card.zodiac || profile.zodiac ? [{ label: 'Zodiac', cardValue: card.zodiac || 'Not listed', profileValue: profile.zodiac || 'Not shared', state: card.zodiac && profile.zodiac ? card.zodiac === profile.zodiac ? 'match' : 'different' : 'partial' }] : []),
    ...(card.listening || profile.listening ? [{ label: 'Listening time', cardValue: card.listening || 'Not listed', profileValue: profile.listening || 'Not shared', state: card.listening && profile.listening ? card.listening === profile.listening ? 'match' : 'partial' : 'partial' }] : []),
    ...(card.joinedSpotify || profile.joinedSpotify ? [{ label: 'Joined Spotify', cardValue: card.joinedSpotify || 'Not listed', profileValue: profile.joinedSpotify || 'Not shared', state: card.joinedSpotify && profile.joinedSpotify ? card.joinedSpotify.toLowerCase() === profile.joinedSpotify.toLowerCase() ? 'match' : 'different' : 'partial' }] : []),
  ];
  return <article className="evidence-direction"><h3>{title}</h3><div className="evidence-rows">{rows.map(row=><div className="evidence-row" key={row.label}><span>{row.label}</span><strong>{row.cardValue} <i aria-hidden="true">→</i> {row.profileValue}</strong><b className={`evidence-state ${row.state}`} aria-label={row.state==='match'?'Confirmed':row.state==='partial'?'Not compared':'Does not match'}>{row.state==='match'?'✓':row.state==='partial'?'·':'!'}</b></div>)}</div></article>;
}
function MatchCard({ title, person, imageUrl }: { title: string; person: Person; imageUrl?: string | null }) {
  return <figure className="evidence-card"><figcaption>{title}</figcaption>{imageUrl ? <img src={imageUrl} alt={title} loading="lazy"/> : <div className="evidence-card-fallback"><Details person={person}/></div>}</figure>;
}
function Wave() { return <div className="status-wave" aria-hidden="true"><i className="wave"/><i className="wave" style={{height:38}}/><i className="wave" style={{height:22}}/><i className="wave" style={{height:33}}/><i className="wave" style={{height:16}}/></div>; }

export default function Status({ token }: { token: string }) {
  const [d, setD] = useState<StatusData | null>(null), [miss, setMiss] = useState(false), [gone, setGone] = useState(false), [copied, setCopied] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const call = (method: string, retryEmail = true) => fetch('/api/status', { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, retryEmail }) });
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const load = async (initial = false, retryEmail = true) => {
      try {
        const response = await call('POST', retryEmail);
        if (!response.ok) { if (initial && active) setMiss(true); return; }
        const next: StatusData = await response.json();
        if (!active) return;
        if (next.status === 'matched') setCelebrate(true);
        setD(current => ({ ...next, emailNotification: next.emailNotification ?? current?.emailNotification }));
        const retryDelivery = (next.emailNotification?.retryable ?? 0) > 0;
        if (next.status !== 'matched' || !next.partner || !next.matchSharing?.bothOptedIn || retryDelivery) timer = setTimeout(() => void load(false, retryDelivery), retryDelivery ? 25000 : 15000);
      } catch { if (initial && active) setMiss(true); }
    };
    void load(true);
    return () => { active = false; clearTimeout(timer); };
  }, [token]);
  async function del() { if (confirm('Delete your entry, card image and social handles permanently?')) { const r = await call('DELETE'); if (r.ok) setGone(true); } }
  async function setStoryOptIn(optedIn: boolean) {
    const response = await fetch('/api/status/share', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, optedIn }) });
    if (!response.ok) return;
    const result = await response.json();
    setD(current => current ? { ...current, matchSharing: { ...(current.matchSharing ?? { matchId: '', youOptedIn: false, twinOptedIn: false, bothOptedIn: false }), ...result } } : current);
  }
  async function share() {
    const storyId = matched && d?.matchSharing?.bothOptedIn ? d.matchSharing.matchId : null;
    const data = storyId ? { title: 'An Audio Twin story', text: 'Two Audio Twin cards found each other. ✨', url: `${location.origin}/twin-story/${storyId}` }
      : { title: 'Find your Audio Twin', text: 'Spotify gave me an Audio Twin card. Find the person behind yours ✨', url: `${location.origin}/find` };
    if (navigator.share) { try { await navigator.share(data); } catch { /* user cancelled */ } }
    else { await navigator.clipboard.writeText(`${data.text} ${data.url}`); setCopied(true); }
  }
  if (gone) return <main className="page"><div className="center-card"><span className="page-label">Entry deleted</span><h1 style={{fontSize:44,marginTop:14}}>You’re all cleared.</h1><Link className="btn" href="/">Back home</Link></div></main>;
  if (miss) return <main className="page"><div className="center-card"><span className="page-label">Private status link</span><h1 style={{fontSize:44,marginTop:14}}>Entry not found.</h1><p className="lead" style={{margin:'0 auto 20px'}}>Invalid link or deleted entry.</p><Link className="btn" href="/">Back home</Link></div></main>;
  if (!d) return <main className="page"><div className="center-card"><p className="page-label pulse">Checking your Audio Twin status…</p></div></main>;
  const matched = d.status === 'matched' && d.partner;
  const date = new Date(d.createdAt).toLocaleDateString('en', {month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
  return <main className="page status-layout">
    {matched ? <>
      <header className={`status-heading match-heading ${celebrate?'match-arrival':''}`}><div className="match-burst" aria-hidden="true"><span>♫</span>{Array.from({length:32},(_,i)=><i key={i} className={`confetti confetti-${i%6}`} style={{left:`${(i*37)%100}%`,animationDelay:`${(i%9)*55}ms`}}/>)}</div><span className="page-label"><i className="status-dot"/> It’s mutual</span><h1><span className="match-highlight">It’s a match!</span></h1><p className="lead">Your Wrapped twin is here.</p></header>
      <section className="status-card reveal"><div className="status-pair">
        <article className="profile-tile"><span className="profile-kicker">You</span><Details person={d.viewer}/></article><Wave/>
        <article className="profile-tile"><span className="profile-kicker">Your Audio Twin</span><Details person={d.partner}/></article>
      </div>
      <section className="match-evidence"><div className="match-evidence-heading"><span className="page-label">Two-way card check</span><h2>The details line up.</h2><p>Each card described the other person. Compare the card values with the details they shared.</p></div>
        <div className="evidence-cards"><MatchCard title="Your twin’s card" person={d.card} imageUrl={d.cardUrl}/><MatchCard title="The card your twin used to find you" person={d.partnerCard ?? d.viewer} imageUrl={d.partnerCardUrl}/></div>
        <div className="evidence-grid"><EvidenceDirection title="Your card → their details" card={d.card} profile={d.partner!}/><EvidenceDirection title="Their card → your details" card={d.partnerCard ?? { country: '' }} profile={d.viewer}/></div>
        <p className="evidence-note">Country and age are the core checks. Zodiac and Spotify join date must agree when both are known; listening time is an extra clue.</p>
      </section>
      <div className="form-note" style={{marginTop:22}}>You both chose to share these details.</div>
      {d.emailNotification && <p className="email-delivery-note" role="status">{d.emailNotification.configurationMissing ? 'Match email is not configured on the server yet.' : d.emailNotification.providerRejected ? 'The email service rejected this notification. Check the Resend API key and verified sender in Vercel.' : d.emailNotification.retryable > 0 ? 'Email delivery is delayed. We’ll retry automatically.' : d.emailNotification.optedIn === 0 ? 'Neither person added an email for match alerts.' : d.emailNotification.delivered >= d.emailNotification.optedIn ? `Resend accepted the match alert for ${d.emailNotification.optedIn === 1 ? 'one address' : 'both addresses'}. Check spam if it hasn’t arrived.` : 'Match alert is being sent.'}</p>}
      <section className="story-consent"><span className="page-label">Share your twin story</span><p>Publish only your country-to-country match. Names, cards, ages and socials stay private.</p><label><input type="checkbox" checked={Boolean(d.matchSharing?.youOptedIn)} onChange={event => void setStoryOptIn(event.target.checked)}/> I’m happy to share our anonymous story</label>{d.matchSharing?.bothOptedIn ? <div className="story-ready"><Link className="section-link" href={`/twin-story/${d.matchSharing.matchId}`}>View the public story →</Link><button className="text-button" onClick={() => void share()}>Share ↗</button></div> : d.matchSharing?.youOptedIn ? <small>Waiting for your twin to agree too.</small> : null}</section>
      {d.partner?.socials?.length ? <div style={{marginTop:22}}><h3>Your twin’s socials</h3><div className="social-list">{d.partner.socials.map(s=><a className="social-link" key={s.name} href={s.url} target="_blank" rel="noopener noreferrer">{s.name} · @{s.user} ↗</a>)}</div></div> : <p className="muted" style={{marginTop:22}}>Your twin hasn’t added a social handle yet.</p>}
      <button className="btn btn-secondary" onClick={share}>Share your match ↗</button></section>
      <section className="match-support reveal"><span className="page-label">Optional support</span><h2>Buy us a coffee?</h2><p className="small">Help keep Audio Twin free.</p><a className="btn" href="https://www.paypal.com/ncp/payment/MVWXQ5JPTT7LJ" target="_blank" rel="noopener noreferrer">Buy me a coffee <span aria-hidden="true">↗</span></a></section>
    </> : <>
      <header className="status-heading"><span className="page-label"><i className="status-dot"/> {d.status==='needs_verification'?'Under review':'Waiting for your twin'}</span><h1>Your twin is out there.</h1><p className="lead">We’ll update this page when they join.</p></header>
      {d.status==='needs_verification'&&<p className="form-note" style={{marginBottom:18}}>We’re waiting for a clear match.</p>}
      <section className="status-card"><div className="status-pair">
        <article className="profile-tile">{d.cardUrl?<img src={d.cardUrl} alt="Your submitted Audio Twin card" style={{width:'100%',maxHeight:180,objectFit:'contain',borderRadius:12}}/>:<div className="upload-icon" aria-hidden="true">♫</div>}<span className="profile-kicker">Your submitted card</span><Details person={d.card}/></article>
        <Wave/>
        <article className="profile-tile looking"><span className="upload-icon" aria-hidden="true">♫</span><span className="profile-kicker">Looking for</span><Details person={d.viewer}/></article>
      </div>
      <div className="status-meta"><div><span>Date joined</span><strong>{date}</strong></div><div><span>Matching status</span><strong className="match-highlight">{d.status==='needs_verification'?'Under review':'Waiting for your twin'}</strong></div><div><span>Private link</span><strong>Save this page</strong></div></div></section>
      <section className="share-panel"><div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:16,flexWrap:'wrap'}}><div><h3>Help your twin find you.</h3><p className="small" style={{margin:0}}>Your handles stay private.</p></div><button className="btn" onClick={share}>Share ↗</button></div>
        {copied&&<p className="small" role="status" style={{marginTop:12}}>Link copied.</p>}
        <div className="share-preview"><span className="page-label">Audio Twin</span><p>I’m looking for my Audio Twin{d.viewer?.country?` in ${d.viewer.country}`:''}.</p></div>
      </section>
    </>}
    <div style={{display:'flex',justifyContent:'center',gap:20,flexWrap:'wrap',marginTop:26}}><Link className="section-link" href="/faq">Questions about matching?</Link><button className="btn btn-danger" onClick={del}>Delete my entry</button></div>
  </main>;
}
