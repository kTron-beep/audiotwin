import Link from 'next/link';
export const metadata = { title: 'Support Audio Twin', description: 'Help keep the Audio Twin project running.' };
const paypal = 'https://www.paypal.com/ncp/payment/MVWXQ5JPTT7LJ';
export default function Support() { return <main className="page"><div className="center-card">
  <span className="page-label">♡ Optional support</span><h1 style={{fontSize:'clamp(36px,5vw,54px)',marginTop:16}}>Help keep the music playing.</h1>
  <p className="lead" style={{margin:'0 auto 26px'}}>Audio Twin is a free independent project. If you enjoyed using it, a contribution helps with development and hosting.</p>
  <div className="form-note" style={{textAlign:'left',marginBottom:22}}>Contributions are completely optional. Supporting Audio Twin does not unlock extra matching features—every listener gets the same experience for free.</div>
  <a className="btn" href={paypal} target="_blank" rel="noopener noreferrer">Support Audio Twin <span aria-hidden="true">↗</span></a>
  <p className="small" style={{marginTop:18}}>You’ll continue to get the same matching experience whether or not you contribute.</p>
  <Link className="section-link" href="/">Back to Audio Twin</Link>
</div></main>; }
