import Link from 'next/link';

export const metadata = { title: 'Support Audio Twin', description: 'Help keep Audio Twin free for everyone.' };

export default function Support() {
  return <main className="page">
    <div className="center-card">
      <span className="page-label">Optional support</span>
      <h1 style={{fontSize:'clamp(36px,5vw,54px)',marginTop:16}}>Help keep the music playing.</h1>
      <p className="lead" style={{margin:'0 auto 26px'}}>Audio Twin is free for everyone. If you enjoy the project, you can make an optional contribution toward hosting and development.</p>
      <a className="btn" href="https://www.paypal.com/ncp/payment/MVWXQ5JPTT7LJ" target="_blank" rel="noopener noreferrer">Buy us a coffee <span aria-hidden="true">↗</span></a>
      <p className="small" style={{marginTop:18}}>Contributing does not change your match or unlock extra features.</p>
      <Link className="section-link" href="/">Back to Audio Twin</Link>
    </div>
  </main>;
}
