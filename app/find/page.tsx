'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { countries, normCountry } from '@/lib/util';

type Card = { country: string; age: string; zodiac: string; listening: string };
type Entry = { card: Card; country: string; birthYear: string; ownZodiac: string; ownListening: string; email: string; instagram: string; tiktok: string; snapchat: string; x: string };
const emptyCard: Card = { country: '', age: '', zodiac: '', listening: '' };
const emptyEntry: Entry = { card: emptyCard, country: '', birthYear: '', ownZodiac: '', ownListening: '', email: '', instagram: '', tiktok: '', snapchat: '', x: '' };
const zodiacSigns = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
const listeningTimes = ['Early morning','Morning','Afternoon','Early evening','Evening','Late night','Late nights'];

function readCardDetails(text: string) {
  const lines = text.split(/\r?\n/).map(line => line.replace(/[|_]/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
  const afterLabel = (labels: RegExp) => {
    for (let i = 0; i < lines.length; i++) {
      const match = lines[i].match(labels);
      if (!match) continue;
      const rest = lines[i].slice(match.index! + match[0].length).replace(/^\s*[:\-–]?\s*/, '').trim();
      if (rest && !/^(usually listens|joined spotify|listening peak|star sign|age|located close to)$/i.test(rest)) return rest;
      if (lines[i + 1] && !/^(usually listens|joined spotify|listening peak|star sign|age|located close to)$/i.test(lines[i + 1])) return lines[i + 1];
    }
    return '';
  };
  const countryText = afterLabel(/located\s+(?:close|near)\s+to|country/i);
  const location = countryText.match(/(?:^|,\s*)([A-Z][\p{L}' -]+,\s*[A-Z][\p{L}' -]+)/u)?.[1] ?? countryText;
  const ageText = afterLabel(/\bage\b/i);
  const age = ageText.match(/\b(1[0-9]|[2-9][0-9]|100)\b/)?.[1] ?? '';
  const zodiac = afterLabel(/star\s*sign|zodiac/i);
  const listening = afterLabel(/usually\s+listens|listening\s+peak/i);
  return { country: normCountry(location) ?? '', age, zodiac, listening };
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
  const [ocrStatus, setOcrStatus] = useState('');
  const [err, setErr] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  const set = (key: keyof Omit<Entry, 'card'>, value: string) => setF(old => ({ ...old, [key]: value }));
  const setCard = (key: keyof Card, value: string) => setF(old => ({ ...old, card: { ...old.card, [key]: value } }));

  async function pick(file?: File) {
    if (!file) return;
    if (!imageConsent) { setErr('Please agree to store the screenshot privately before uploading it.'); return; }
    setErr(''); setPath(null); setConfirmed(false); setF(old => ({...old,card:{...emptyCard}})); setBusy(true); setPreview(URL.createObjectURL(file));
    const fd = new FormData(); fd.append('file', file);
    setOcrStatus('Loading the free OCR engine…');
    let extracted: ReturnType<typeof readCardDetails> | null = null;
    try {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('eng', undefined, {
        // Pin the worker and WASM assets. Explicit paths avoid relying on
        // bundler URL inference in production builds.
        workerPath: 'https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/worker.min.js',
        corePath: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@6.1.2',
        langPath: 'https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng/4.0.0_best_int',
        logger: ({ status }) => setOcrStatus(status === 'recognizing text' ? 'Reading text on this device…' : 'Preparing the OCR engine…'),
      });
      try {
        const result = await worker.recognize(file);
        extracted = readCardDetails(result.data.text);
      } finally {
        await worker.terminate().catch(error => console.error('OCR worker cleanup failed', error));
      }
    } catch (error) {
      console.error('Browser OCR failed', error);
    }

    if (extracted) setF(old => ({ ...old, card: { ...old.card, ...extracted } }));

    // Upload independently from OCR. Even when a browser blocks the worker or
    // cannot download its model, the image can still be saved and typed in.
    try {
      const r = await fetch('/api/extract', { method: 'POST', body: fd });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(j.error ?? 'The screenshot could not be saved. You can still enter the details manually.'); return; }
      setPath(j.path);
      if (!extracted) setErr('Screenshot saved. Automatic reading could not start here, so please type the card details below.');
      else if (!extracted.country || !extracted.age) setErr('Screenshot read on this device. Check the fields below and fill in anything missing.');
      else setErr('Screenshot read on this device. Please check the prefilled fields.');
    } catch {
      setErr(extracted ? 'We read the card, but could not save the screenshot. Please check the fields below.' : 'Could not save the screenshot or start automatic reading. You can still enter the details manually.');
    } finally {
      setOcrStatus('');
      setBusy(false);
    }
  }

  async function submit() {
    setErr(''); setBusy(true);
    try {
      const r = await fetch('/api/submit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...f, path, confirmed, consent }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(j.error ?? 'Something went wrong. Please try again.'); return; }
      location.href = `/s/${j.token}`;
    } catch { setErr('We could not submit your entry. Check your connection and try again.'); }
    finally { setBusy(false); }
  }

  const validCard = Boolean(f.card.country && Number.isInteger(Number(f.card.age)) && Number(f.card.age) >= 10 && Number(f.card.age) <= 100);
  const validProfile = Boolean(f.country && Number.isInteger(Number(f.birthYear)) && Number(f.birthYear) >= new Date().getFullYear() - 100 && Number(f.birthYear) <= new Date().getFullYear() - 13);
  return <main className="page form-page">
      <header className="form-head"><span className="page-label">Your search starts here</span><h1 style={{fontSize:'clamp(36px,5vw,52px)',marginTop:12}}>Let’s find your person.</h1><p className="lead" style={{margin:'0 auto'}}>First add your twin’s card, then your own details. Free on-device text recognition can prefill the card, or you can type it in yourself.</p></header>
    <div className="stepper" aria-label={`Step ${step} of 3`}>
      {[['1',"Your twin’s card"],['2','Your details'],['3','Your socials']].map(([n,label],i)=><span key={n} style={{display:'contents'}}><span className={`step-chip ${step===i+1?'active':step>i+1?'done':''}`}><i>{step>i+1?'✓':n}</i>{label}</span>{i<2&&<span className="step-line"/>}</span>)}
    </div>
    {err && <p className="form-error" role="alert" style={{marginBottom:16}}>{err}{step===1&&<><br/><strong>You can continue: enter your twin’s country and age in the fields below. The screenshot is optional.</strong></>}</p>}

    {step===1 && <section className="form-panel">
      <span className="page-label">Step 1 · Your twin’s card</span><div className="panel-top" style={{marginTop:12}}><h2>Add the card for the twin you’re looking for.</h2><p>This is the other person’s Audio Twin card, not your own. Upload their screenshot for on-device text recognition, or type these details in manually below.</p></div>
      <div className="form-note" style={{marginBottom:14}}>Free OCR reads the image on your device, so it isn’t sent to an AI service. Text on stylized or blurry cards may need corrections. The optional screenshot is stored privately with your entry.</div>
      <label className="check-row" style={{marginBottom:14}}><input type="checkbox" checked={imageConsent} onChange={e=>setImageConsent(e.target.checked)}/><span>I agree to store this screenshot privately with my entry. Reading happens on this device.</span></label>
      <div className="upload-zone" role="button" tabIndex={0} aria-disabled={!imageConsent} aria-label="Choose your twin’s Audio Twin screenshot" onClick={e=>{if(!imageConsent){setErr('Agree to screenshot storage above to upload an image.');return;}if(e.target!==ref.current)ref.current?.click();}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(imageConsent)ref.current?.click();else setErr('Agree to screenshot storage above to upload an image.');}}} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(imageConsent)void pick(e.dataTransfer.files[0]);else setErr('Agree to screenshot storage above to upload an image.');}}>
        {preview ? <div><img className="upload-preview" src={preview} alt="Selected Audio Twin screenshot"/><p className="small" style={{marginTop:10}}>Click to choose a different screenshot</p></div> : <div><span className="upload-icon" aria-hidden="true">↑</span><b>Drop your Audio Twin screenshot here</b><p className="small" style={{margin:'5px 0 0'}}>JPG, PNG or WebP · max 4 MB · image optional</p></div>}
        <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e=>{const file=e.target.files?.[0];e.currentTarget.value='';void pick(file);}} />
      </div>
      <p className="field-hint" style={{marginTop:10}}>The screenshot is saved privately with your entry. <Link className="section-link" href="/privacy">Privacy details</Link>.</p>
      {busy && <p className="page-label pulse" role="status" style={{marginTop:16}}>{ocrStatus || 'Saving your screenshot…'}</p>}
      <div style={{marginTop:24}}><div className="panel-top"><h3>Your twin’s card details {path && <span className="page-label" style={{marginLeft:8}}>Auto read · please check</span>}</h3><p>If you skipped the screenshot or recognition missed a field, fill it in from the card here.</p></div>
        <div className="form-grid">
          <label className="field"><span>Twin’s country</span><select value={f.card.country} onChange={e=>setCard('country',e.target.value)}><option value="">Select a country</option>{countries.map(c=><option key={c}>{c}</option>)}</select></label>
          <label className="field"><span>Twin’s age</span><input inputMode="numeric" placeholder="24" value={f.card.age} onChange={e=>setCard('age',e.target.value)}/></label>
          <label className="field"><span>Zodiac sign <small>(optional)</small></span><select value={f.card.zodiac} onChange={e=>setCard('zodiac',e.target.value)}><option value="">Select a sign</option>{zodiacSigns.map(z=><option key={z}>{z}</option>)}</select></label>
          <label className="field"><span>Peak listening time <small>(optional)</small></span><select value={f.card.listening} onChange={e=>setCard('listening',e.target.value)}><option value="">Select a time</option>{listeningTimes.map(t=><option key={t}>{t}</option>)}</select></label>
        </div>
        <label className="check-row"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/><span>I’ve checked these details against my twin’s Audio Twin card.</span></label>
      </div>
      <div className="form-actions" style={{justifyContent:'flex-end'}}><button className="btn" disabled={!validCard||!confirmed||busy} onClick={()=>{setErr('');setStep(2);window.scrollTo({top:0,behavior:'smooth'});}}>Confirm card &amp; continue <span aria-hidden="true">→</span></button></div>
    </section>}

    {step===2 && <section className="form-panel">
      <span className="page-label">Step 2 · Your details</span><div className="panel-top" style={{marginTop:12}}><h2>Now, add your side of the match card.</h2><p>These are your details. When a match is found, we’ll show them beside the twin card you entered in step 1.</p></div>
      <div className="form-grid">
        <label className="field"><span>Your country</span><select value={f.country} onChange={e=>set('country',e.target.value)}><option value="">Select a country</option>{countries.map(c=><option key={c}>{c}</option>)}</select></label>
        <label className="field"><span>Birth year</span><input inputMode="numeric" placeholder="2002" value={f.birthYear} onChange={e=>set('birthYear',e.target.value)}/><small className="field-hint">Used to check the age shown on a card. We don’t need your full date of birth.</small></label>
        <label className="field"><span>Your zodiac sign <small>(optional)</small></span><select value={f.ownZodiac} onChange={e=>set('ownZodiac',e.target.value)}><option value="">Select a sign</option>{zodiacSigns.map(z=><option key={z}>{z}</option>)}</select></label>
        <label className="field"><span>Your usual listening time <small>(optional)</small></span><select value={f.ownListening} onChange={e=>set('ownListening',e.target.value)}><option value="">Select a time</option>{listeningTimes.map(t=><option key={t}>{t}</option>)}</select></label>
      </div>
      <label className="field" style={{marginTop:18}}><span>Email me if you find my twin <small>(optional)</small></span><input type="email" autoComplete="email" maxLength={254} placeholder="you@example.com" value={f.email} onChange={e=>set('email',e.target.value)}/><small className="field-hint">Used only for a confirmed match notification. Your email is never shown to your twin.</small></label>
      <div className="form-note" style={{marginTop:18}}>No full name or street address is required. You can leave email blank and check your private status page.</div>
      <div className="form-actions"><button className="btn btn-secondary" onClick={()=>{setErr('');setStep(1);}}>Back</button><button className="btn" disabled={!validProfile} onClick={()=>{setErr('');setStep(3);window.scrollTo({top:0,behavior:'smooth'});}}>Continue to socials <span aria-hidden="true">→</span></button></div>
    </section>}

    {step===3 && <section className="form-panel">
      <div className="panel-top"><h2>How can your twin find you?</h2><p>Your handles stay private and are only revealed after a confirmed reciprocal match.</p></div>
      <label className="field"><span>Instagram username <small>(required)</small></span><input autoCapitalize="none" placeholder="yourusername" value={f.instagram} onChange={e=>set('instagram',e.target.value)}/><small className="field-hint">Enter the username, without the @.</small></label>
      <div className="form-grid">
        <label className="field"><span>TikTok username <small>(optional)</small></span><input autoCapitalize="none" placeholder="yourusername" value={f.tiktok} onChange={e=>set('tiktok',e.target.value)}/></label>
        <label className="field"><span>Snapchat username <small>(optional)</small></span><input autoCapitalize="none" placeholder="yourusername" value={f.snapchat} onChange={e=>set('snapchat',e.target.value)}/></label>
        <label className="field"><span>X username <small>(optional)</small></span><input autoCapitalize="none" placeholder="yourusername" value={f.x} onChange={e=>set('x',e.target.value)}/></label>
      </div>
      <div className="form-note" style={{marginBottom:18}}>Uploading a card doesn’t guarantee a match. Both you and your Audio Twin need to submit cards that match before either person’s handles are shown.</div>
      <div className="check-row"><input id="share-consent" type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><label htmlFor="share-consent">I agree to the <Link className="section-link" href="/privacy" target="_blank">Privacy Policy</Link> and consent to sharing my social handles only with my verified reciprocal Audio Twin.</label></div>
      <div className="form-actions"><button className="btn btn-secondary" onClick={()=>{setErr('');setStep(2);}}>Back</button><button className="btn" disabled={!f.instagram.trim()||!consent||busy} onClick={submit}>{busy?'Submitting…':'Find My Twin'} <span aria-hidden="true">≋</span></button></div>
    </section>}
    <p className="small" style={{textAlign:'center',marginTop:22}}>Questions? <Link className="section-link" href="/faq">Read the FAQ</Link></p>
  </main>;
}
