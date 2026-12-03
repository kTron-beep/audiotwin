'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { countries } from '@/lib/util';

type Card = { country: string; age: string; zodiac: string; listening: string; joinedSpotifyMonth: string; joinedSpotifyYear: string };
type Entry = { card: Card; country: string; birthYear: string; ownZodiac: string; ownListening: string; ownSpotifyMonth: string; ownSpotifyYear: string; email: string; instagram: string; tiktok: string; snapchat: string; x: string };
const emptyCard: Card = { country: '', age: '', zodiac: '', listening: '', joinedSpotifyMonth: '', joinedSpotifyYear: '' };
const emptyEntry: Entry = { card: emptyCard, country: '', birthYear: '', ownZodiac: '', ownListening: '', ownSpotifyMonth: '', ownSpotifyYear: '', email: '', instagram: '', tiktok: '', snapchat: '', x: '' };
const zodiacSigns = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
const listeningTimes = ['Early morning','Morning','Afternoon','Early evening','Evening','Night','Late night'];
const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const spotifyYears = Array.from({ length: 21 }, (_, i) => String(2006 + i));

function spotifyDateParts(value?: string | null) {
  const match = value?.match(/\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?\s+(20\d{2})\b/i);
  if (!match) return { joinedSpotifyMonth: '', joinedSpotifyYear: value?.match(/\b20\d{2}\b/)?.[0] ?? '' };
  const month = months.find(m => m.toLowerCase().startsWith(match[1].slice(0, 3).toLowerCase())) ?? '';
  return { joinedSpotifyMonth: month, joinedSpotifyYear: match[2] };
}

export default function Find() {
  const [step, setStep] = useState(1);
  const [f, setF] = useState<Entry>(emptyEntry);
  const [preview, setPreview] = useState('');
  const [path, setPath] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [imageConsent, setImageConsent] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  const set = (key: keyof Omit<Entry, 'card'>, value: string) => setF(old => ({ ...old, [key]: value }));
  const setCard = (key: keyof Card, value: string) => setF(old => ({ ...old, card: { ...old.card, [key]: value } }));

  async function pick(file?: File) {
    if (!file) return;
    if (!imageConsent) { setErr('Please agree to upload the screenshot for card reading and private storage.'); return; }
    setErr(''); setPath(null); setConfirmed(false); setF(old => ({...old,card:{...emptyCard}})); setBusy(true); setPreview(URL.createObjectURL(file));
    const fd = new FormData(); fd.append('file', file);
    try {
      const r = await fetch('/api/extract', { method: 'POST', body: fd });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(j.error ?? 'The screenshot could not be processed. You can still enter the details manually.'); return; }
      setPath(j.path);
      if (j.card) setF(old => ({ ...old, card: { country: j.card.country ?? '', age: j.card.age == null ? '' : String(j.card.age), zodiac: j.card.zodiac ?? '', listening: j.card.listening ?? '', ...spotifyDateParts(j.card.joinedSpotify) } }));
      if (!j.ocrSucceeded) {
        const message = j.ocrError === 'not_configured' ? 'OCR is not configured. Add ADMIN_KEY in Vercel, then redeploy.'
          : j.ocrError === 'http_404' ? 'EasyOCR was not included in this deployment. Check the Vercel build.'
            : j.ocrError === 'http_401' ? 'EasyOCR authentication failed. Redeploy so both functions share the latest environment settings.'
              : j.ocrError === 'timeout' ? 'EasyOCR timed out while starting. Try again in a moment.'
                : 'EasyOCR could not start. Check the Vercel function logs.';
        setErr(`Screenshot saved. ${message} Manual entry is below.`);
      }
      else if (j.needsManualReview) setErr('EasyOCR read part of the card. Check the fields below and fill in anything missing.');
      else setErr('EasyOCR read the card. Please check the prefilled fields.');
    } catch {
      setErr('We could not process the screenshot. You can still enter the card details manually.');
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    setErr(''); setBusy(true);
    try {
      const joinedSpotify = f.card.joinedSpotifyMonth && f.card.joinedSpotifyYear ? `${f.card.joinedSpotifyMonth} ${f.card.joinedSpotifyYear}` : '';
      const ownSpotifyJoined = f.ownSpotifyMonth && f.ownSpotifyYear ? `${f.ownSpotifyMonth} ${f.ownSpotifyYear}` : '';
      const r = await fetch('/api/submit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...f, ownSpotifyJoined, card: { ...f.card, joinedSpotify }, path, confirmed, consent }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(j.error ?? 'Something went wrong. Please try again.'); return; }
      location.href = `/s/${j.token}`;
    } catch { setErr('We could not submit your entry. Check your connection and try again.'); }
    finally { setBusy(false); }
  }

  const validCard = Boolean(f.card.country && Number.isInteger(Number(f.card.age)) && Number(f.card.age) >= 10 && Number(f.card.age) <= 100 && f.card.joinedSpotifyMonth && f.card.joinedSpotifyYear);
  const validProfile = Boolean(f.country && Number.isInteger(Number(f.birthYear)) && Number(f.birthYear) >= new Date().getFullYear() - 100 && Number(f.birthYear) <= new Date().getFullYear() - 13);
  return <main className="page form-page">
      <header className="form-head"><span className="page-label">Your search starts here</span><h1 style={{fontSize:'clamp(36px,5vw,52px)',marginTop:12}}>Let’s find your person.</h1><p className="lead" style={{margin:'0 auto'}}>Add their card. Then yours.</p></header>
    <div className="stepper" aria-label={`Step ${step} of 3`}>
      {[['1',"Your twin’s card"],['2','Your details'],['3','Your socials']].map(([n,label],i)=><span key={n} style={{display:'contents'}}><span className={`step-chip ${step===i+1?'active':step>i+1?'done':''}`}><i>{step>i+1?'✓':n}</i>{label}</span>{i<2&&<span className="step-line"/>}</span>)}
    </div>
    {err && <p className="form-error" role="alert" style={{marginBottom:16}}>{err}{step===1&&<><br/><strong>Manual entry is below.</strong></>}</p>}

    {step===1 && <section className="form-panel">
      <span className="page-label">Step 1 · Your twin’s card</span><div className="panel-top" style={{marginTop:12}}><h2>The card you’re looking for.</h2><p>Upload a screenshot or enter it below.</p></div>
      <div className="form-note" style={{marginBottom:14}}>EasyOCR reads the image on our server. Check its results.</div>
      <label className="check-row" style={{marginBottom:14}}><input type="checkbox" checked={imageConsent} onChange={e=>setImageConsent(e.target.checked)}/><span>I agree to screenshot processing and private storage.</span></label>
      <div className="upload-zone" role="button" tabIndex={0} aria-disabled={!imageConsent} aria-label="Choose your twin’s Audio Twin screenshot" onClick={e=>{if(!imageConsent){setErr('Agree to screenshot processing and storage above to upload an image.');return;}if(e.target!==ref.current)ref.current?.click();}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(imageConsent)ref.current?.click();else setErr('Agree to screenshot processing and storage above to upload an image.');}}} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(imageConsent)void pick(e.dataTransfer.files[0]);else setErr('Agree to screenshot processing and storage above to upload an image.');}}>
        {preview ? <div><img className="upload-preview" src={preview} alt="Selected Audio Twin screenshot"/><p className="small" style={{marginTop:10}}>Choose another image</p></div> : <div><span className="upload-icon" aria-hidden="true">↑</span><b>Upload screenshot</b><p className="small" style={{margin:'5px 0 0'}}>JPG, PNG, WebP · optional · 4 MB max</p></div>}
        <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e=>{const file=e.target.files?.[0];e.currentTarget.value='';void pick(file);}} />
      </div>
      <p className="field-hint" style={{marginTop:10}}><Link className="section-link" href="/privacy">Privacy details</Link></p>
      {busy && <p className="page-label pulse" role="status" style={{marginTop:16}}>Reading and saving your screenshot…</p>}
      <div style={{marginTop:24}}><div className="panel-top"><h3>Your twin’s card details {path && <span className="page-label" style={{marginLeft:8}}>Auto read · check</span>}</h3></div>
        <div className="form-grid">
          <label className="field"><span>Twin’s country</span><select value={f.card.country} onChange={e=>setCard('country',e.target.value)}><option value="">Select a country</option>{countries.map(c=><option key={c}>{c}</option>)}</select></label>
          <label className="field"><span>Twin’s age</span><input inputMode="numeric" placeholder="24" value={f.card.age} onChange={e=>setCard('age',e.target.value)}/></label>
          <label className="field"><span>Zodiac sign <small>(optional)</small></span><select value={f.card.zodiac} onChange={e=>setCard('zodiac',e.target.value)}><option value="">Select a sign</option>{zodiacSigns.map(z=><option key={z}>{z}</option>)}</select></label>
          <label className="field"><span>Peak listening time <small>(optional)</small></span><select value={f.card.listening} onChange={e=>setCard('listening',e.target.value)}><option value="">Select a time</option>{listeningTimes.map(t=><option key={t}>{t}</option>)}</select></label>
          <div className="field" style={{gridColumn:'1 / -1'}}><span>Joined Spotify <small>(required)</small></span><div className="form-grid" style={{marginTop:0}}>
            <label className="field"><span>Month</span><select value={f.card.joinedSpotifyMonth} onChange={e=>setCard('joinedSpotifyMonth',e.target.value)}><option value="">Select month</option>{months.map(m=><option key={m}>{m}</option>)}</select></label>
            <label className="field"><span>Year</span><select value={f.card.joinedSpotifyYear} onChange={e=>setCard('joinedSpotifyYear',e.target.value)}><option value="">Select year</option>{spotifyYears.map(y=><option key={y}>{y}</option>)}</select></label>
          </div></div>
        </div>
        <label className="check-row"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/><span>I’ve checked these details against my twin’s Audio Twin card.</span></label>
      </div>
      <div className="form-actions" style={{justifyContent:'flex-end'}}><button className="btn" disabled={!validCard||!confirmed||busy} onClick={()=>{setErr('');setStep(2);window.scrollTo({top:0,behavior:'smooth'});}}>Confirm card &amp; continue <span aria-hidden="true">→</span></button></div>
    </section>}

    {step===2 && <section className="form-panel">
      <span className="page-label">Step 2 · Your details</span><div className="panel-top" style={{marginTop:12}}><h2>Your side of the card.</h2></div>
      <div className="form-grid">
        <label className="field"><span>Your country</span><select value={f.country} onChange={e=>set('country',e.target.value)}><option value="">Select a country</option>{countries.map(c=><option key={c}>{c}</option>)}</select></label>
        <label className="field"><span>Birth year</span><input inputMode="numeric" placeholder="2002" value={f.birthYear} onChange={e=>set('birthYear',e.target.value)}/><small className="field-hint">Used to check the age shown on a card. We don’t need your full date of birth.</small></label>
        <label className="field"><span>Your zodiac sign <small>(optional)</small></span><select value={f.ownZodiac} onChange={e=>set('ownZodiac',e.target.value)}><option value="">Select a sign</option>{zodiacSigns.map(z=><option key={z}>{z}</option>)}</select></label>
        <label className="field"><span>Your usual listening time <small>(optional)</small></span><select value={f.ownListening} onChange={e=>set('ownListening',e.target.value)}><option value="">Select a time</option>{listeningTimes.map(t=><option key={t}>{t}</option>)}</select></label>
        <div className="field" style={{gridColumn:'1 / -1'}}><span>Your Spotify join date <small>(optional)</small></span><div className="form-grid" style={{marginTop:0}}>
          <label className="field"><span>Month</span><select value={f.ownSpotifyMonth} onChange={e=>set('ownSpotifyMonth',e.target.value)}><option value="">Select month</option>{months.map(m=><option key={m}>{m}</option>)}</select></label>
          <label className="field"><span>Year</span><select value={f.ownSpotifyYear} onChange={e=>set('ownSpotifyYear',e.target.value)}><option value="">Select year</option>{spotifyYears.map(y=><option key={y}>{y}</option>)}</select></label>
        </div></div>
      </div>
      <label className="field" style={{marginTop:18}}><span>Email match alerts <small>(optional)</small></span><input type="email" autoComplete="email" maxLength={254} placeholder="you@example.com" value={f.email} onChange={e=>set('email',e.target.value)}/><small className="field-hint">Only used for a confirmed match. Never shared.</small></label>
      <div className="form-actions"><button className="btn btn-secondary" onClick={()=>{setErr('');setStep(1);}}>Back</button><button className="btn" disabled={!validProfile} onClick={()=>{setErr('');setStep(3);window.scrollTo({top:0,behavior:'smooth'});}}>Continue to socials <span aria-hidden="true">→</span></button></div>
    </section>}

    {step===3 && <section className="form-panel">
      <div className="panel-top"><h2>How can your twin find you?</h2><p>Handles show only after a match.</p></div>
      <label className="field"><span>Instagram username <small>(required)</small></span><input autoCapitalize="none" placeholder="yourusername" value={f.instagram} onChange={e=>set('instagram',e.target.value)}/><small className="field-hint">Enter the username, without the @.</small></label>
      <div className="form-grid">
        <label className="field"><span>TikTok username <small>(optional)</small></span><input autoCapitalize="none" placeholder="yourusername" value={f.tiktok} onChange={e=>set('tiktok',e.target.value)}/></label>
        <label className="field"><span>Snapchat username <small>(optional)</small></span><input autoCapitalize="none" placeholder="yourusername" value={f.snapchat} onChange={e=>set('snapchat',e.target.value)}/></label>
        <label className="field"><span>X username <small>(optional)</small></span><input autoCapitalize="none" placeholder="yourusername" value={f.x} onChange={e=>set('x',e.target.value)}/></label>
      </div>
      <div className="form-note" style={{marginBottom:18}}>Both cards must match before handles are shared.</div>
      <div className="check-row"><input id="share-consent" type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><label htmlFor="share-consent">I agree to the <Link className="section-link" href="/privacy" target="_blank">Privacy Policy</Link> and consent to sharing my social handles only with my verified reciprocal Audio Twin.</label></div>
      <div className="form-actions"><button className="btn btn-secondary" onClick={()=>{setErr('');setStep(2);}}>Back</button><button className="btn" disabled={!f.instagram.trim()||!consent||busy} onClick={submit}>{busy?'Submitting…':'Find My Twin'} <span aria-hidden="true">≋</span></button></div>
    </section>}
    <p className="small" style={{textAlign:'center',marginTop:22}}>Questions? <Link className="section-link" href="/faq">Read the FAQ</Link></p>
  </main>;
}
