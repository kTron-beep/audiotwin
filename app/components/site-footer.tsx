import Link from 'next/link';
export default function SiteFooter() {
  return <footer className="site-footer">
    <div className="footer-inner"><div><div className="brand footer-brand"><span className="brand-icon"><img src="/images/audio-twin-logo.png" alt=""/></span><span>Audio Twin</span></div><div className="small">Made for people curious enough to find their twin.</div></div>
      <nav className="footer-links" aria-label="Footer navigation"><Link href="/privacy">Privacy policy</Link><Link href="/faq">FAQ</Link><Link href="/support">Support the project</Link><Link href="mailto:hello@audiotwin.app">Contact</Link></nav>
    </div>
    <p className="disclaimer">Audio Twin is an independent fan-made project and is not affiliated with, endorsed by, or connected to Spotify.</p>
  </footer>;
}
