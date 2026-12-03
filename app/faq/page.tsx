import Link from 'next/link';
export const metadata = { title: 'FAQ — Audio Twin', description: 'Answers about Audio Twin matching and privacy.' };
const items = [
  ['What is an Audio Twin?', 'The listener described by your Spotify Wrapped card.'],
  ['How does matching work?', 'Both cards must match each other.'],
  ['How will I know?', 'Your status page updates. Add an email for match alerts.'],
  ['Are matches random?', 'No. We only confirm reciprocal matches.'],
  ['What if my twin never joins?', 'Your entry waits. Share your private link to help them find you.'],
  ['Can I delete my entry?', 'Yes. Delete it from your private status page.'],
  ['Are my handles public?', 'No. They’re shared only after a confirmed match.'],
  ['Is this an official Spotify service?', 'No. Audio Twin is an independent fan made project and is not affiliated with Spotify.'],
  ['Is it free?', 'Yes. Donations are optional and don’t unlock features.'],
];
export default function FAQ() { return <main className="page page-narrow"><header className="section-head" style={{textAlign:'left'}}><span className="page-label">FAQ</span><h1 style={{fontSize:'clamp(38px,6vw,58px)'}}>Quick answers</h1></header>
  <div>{items.map(([q,a],i)=><details className="faq-row" key={q} open={i===0}><summary>{q}<span aria-hidden="true">＋</span></summary><p>{a}</p></details>)}</div>
  <div className="form-note" style={{marginTop:32}}>Still have a question? <Link className="section-link" href="mailto:hello@audiotwin.app">Contact us</Link>.</div>
</main>; }
