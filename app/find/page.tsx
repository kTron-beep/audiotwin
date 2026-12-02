'use client';
import { useState, useRef } from 'react';
import { countries } from '@/lib/util';
export default function Find() {
  const [prev, setPrev] = useState<string>(''); const [up, setUp] = useState<any>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const [f, setF] = useState<any>({ card: { country: '', age: '', zodiac: '', listening: '' }, country: '', birthYear: '', instagram: '', tiktok: '', snapchat: '', x: '' });
  const [ok, setOk] = useState(false), [consent, setConsent] = useState(false); const ref = useRef<HTMLInputElement>(null);
  const set = (k: string, v: string) => setF((o: any) => ({ ...o, [k]: v })); const setC = (k: string, v: string) => setF((o: any) => ({ ...o, card: { ...o.card, [k]: v } }));
  async function pick(file?: File) {
    if (!file) return; setErr('');
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setErr('Use a JPG, PNG or WebP image.');
    if (file.size > 4_000_000) return setErr('Image must be under 4 MB.');
    setPrev(URL.createObjectURL(file)); setBusy(true);
    const fd = new FormData(); fd.append('file', file);
    const r = await fetch('/api/extract', { method: 'POST', body: fd }).catch(() => null); const j = await r?.json().catch(() => null); setBusy(false);
    if (!r?.ok) return setErr(j?.error ?? 'Upload failed.');
    setUp(j); setF((o: any) => ({ ...o, card: { country: j.card.country ?? '', age: j.card.age ?? '', zodiac: j.card.zodiac ?? '', listening: j.card.listening ?? '' } }));
  }
  async function submit() {
    setErr(''); setBusy(true);
    const r = await fetch('/api/submit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...f, path: up.path, confirmed: ok, consent }) }).catch(() => null);
    const j = await r?.json().catch(() => null); setBusy(false);
    if (!r?.ok) return setErr(j?.error ?? 'Something went wrong.');
    location.href = `/s/${j.token}`;
  }
  return <main><p className="label">STEP 1 OF 1</p><h1 style={{ fontSize: '2.4rem' }}>Upload your card</h1>
    <div className="drop" onClick={() => ref.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}>
      {prev ? <img className="cardimg" src={prev} alt="Your card" style={{ maxHeight: 360 }} /> : <p>Tap to choose your Audio Twin screenshot<br /><small>or drop it here · JPG, PNG, WebP · max 4 MB</small></p>}
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e => pick(e.target.files?.[0])} /></div>
    {busy && <p className="pulse">Reading your card…</p>}{err && <p className="err" role="alert">{err}</p>}
    {up && <div>
      <div className="card"><b>Card details</b> <small>(describes your twin — check and fix)</small>
        {up.confidence < 0.7 && <p className="err">We couldn’t read everything confidently — please fill in what the card shows.</p>}
        <label>Country on card</label><select value={f.card.country} onChange={e => setC('country', e.target.value)}><option value="">Select…</option>{countries.map(c => <option key={c}>{c}</option>)}</select>
        <label>Age on card</label><input inputMode="numeric" value={f.card.age} onChange={e => setC('age', e.target.value)} />
        <label>Zodiac (optional)</label><input value={f.card.zodiac} onChange={e => setC('zodiac', e.target.value)} />
        <label>Listening time (optional)</label><input value={f.card.listening} onChange={e => setC('listening', e.target.value)} />
        <label><input type="checkbox" style={{ width: 'auto', minHeight: 0 }} checked={ok} onChange={e => setOk(e.target.checked)} /> These match my card</label></div>
      <div className="card"><b>About you</b><br />
        <label>Your birth year</label><input inputMode="numeric" placeholder="2005" value={f.birthYear} onChange={e => set('birthYear', e.target.value)} />
        <label>Your country</label><select value={f.country} onChange={e => set('country', e.target.value)}><option value="">Select…</option>{countries.map(c => <option key={c}>{c}</option>)}</select>
        <label>Instagram username (required)</label><input autoCapitalize="none" value={f.instagram} onChange={e => set('instagram', e.target.value)} />
        <label>TikTok (optional)</label><input autoCapitalize="none" value={f.tiktok} onChange={e => set('tiktok', e.target.value)} />
        <label>Snapchat (optional)</label><input autoCapitalize="none" value={f.snapchat} onChange={e => set('snapchat', e.target.value)} />
        <label>X (optional)</label><input autoCapitalize="none" value={f.x} onChange={e => set('x', e.target.value)} /></div>
      <label><input type="checkbox" style={{ width: 'auto', minHeight: 0 }} checked={consent} onChange={e => setConsent(e.target.checked)} /> I understand that my Audio Twin card describes the person I’m looking for. I voluntarily agree to share my social usernames with that person if a confirmed match is found.</label>
      <p><button className="btn" disabled={busy || !ok || !consent} onClick={submit}>Submit my entry</button></p></div>}
  </main>;
}
