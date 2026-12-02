import Link from 'next/link';
export const metadata = { title: 'FAQ — Audio Twin', description: 'Answers about Audio Twin matching and privacy.' };
const items = [
  ['What exactly is an Audio Twin?', 'In Spotify Wrapped, an Audio Twin card describes another real listener with similar music habits. It can include their country, age, zodiac sign and peak listening time.'],
  ['How does Audio Twin find people?', 'We check for a reciprocal match: your card must fit another person’s profile, and their card must fit yours. Both people need to take part.'],
  ['How will I know when we match?', 'Your private status page updates automatically while it is open. You can also leave an email address when you join and we will email you when a reciprocal match is confirmed. The match page reveals the social handles you both agreed to share and offers an optional PayPal coffee contribution.'],
  ['Does it randomly match users?', 'Never. We do not assign random listeners or approximate matches. Both submitted cards need to point to each other.'],
  ['What if my twin never joins?', 'A match is not guaranteed. Your entry stays in the system while we wait. You can share your private status page to help your twin find the project.'],
  ['Can I delete my submission?', 'Yes. Open your private status link and choose “Delete my entry”. That removes your entry and uploaded card image.'],
  ['Are my social handles public?', 'No. There is no public directory. Handles are revealed on a confirmed reciprocal match when both participants have consented to share them.'],
  ['Is this an official Spotify service?', 'No. Audio Twin is an independent fan made project and is not affiliated with Spotify.'],
  ['Is the platform free?', 'Yes. Audio Twin is free to use. After a confirmed match, you may optionally contribute toward hosting costs. It does not unlock extra features.'],
];
export default function FAQ() { return <main className="page page-narrow"><header className="section-head" style={{textAlign:'left'}}><span className="page-label">Questions & answers</span><h1 style={{fontSize:'clamp(38px,6vw,58px)'}}>Frequently asked questions</h1><p className="lead">Everything you need to know about reciprocal matching, privacy, and how Audio Twin works.</p></header>
  <div>{items.map(([q,a],i)=><details className="faq-row" key={q} open={i===0}><summary>{q}<span aria-hidden="true">＋</span></summary><p>{a}</p></details>)}</div>
  <div className="form-note" style={{marginTop:32}}>Still have a question? <Link className="section-link" href="mailto:hello@audiotwin.app">Contact us</Link>.</div>
</main>; }
