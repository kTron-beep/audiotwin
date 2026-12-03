import Link from 'next/link';
export default function SiteFooter() {
  return <footer className="site-footer">
    <div className="footer-inner"><div><div className="brand footer-brand"><span className="brand-icon"><img src="/images/audio-twin-logo.png" alt=""/></span><span>Audio Twin</span></div><div className="small">Find the listener behind your card.</div><a className="creator-credit" href="https://www.instagram.com/call.me.ktron/" target="_blank" rel="noopener noreferrer">Built by <strong>@call.me.ktron</strong> <span aria-hidden="true">↗</span></a></div>
      <nav className="footer-links" aria-label="Footer navigation"><Link href="/privacy">Privacy policy</Link><Link href="/faq">FAQ</Link><Link href="mailto:hello@audiotwin.app">Contact</Link></nav>
    </div>
    <p className="disclaimer">Audio Twin is an independent fan-made project and is not affiliated with, endorsed by, or connected to Spotify.</p>
  </footer>;
}
