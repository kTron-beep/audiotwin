'use client';
import Link from 'next/link';
import { useState } from 'react';

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  return <header className="site-header">
    <div className="nav-container">
      <Link className="brand" href="/" onClick={() => setOpen(false)}><span className="brand-icon"><img src="/images/audio-twin-logo.png" alt=""/></span><span>Audio Twin</span></Link>
      <nav className="nav-links" aria-label="Primary navigation">
        <Link href="/#how-it-works">How it works</Link><Link href="/faq">FAQ</Link><Link href="/support">Support</Link><Link href="/my-twin">My Audio Twin</Link>
      </nav>
      <div className="nav-actions"><Link className="btn" href="/find">Find My Twin</Link>
        <button className="menu-toggle" type="button" aria-label={open ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '×' : '☰'}</button>
      </div>
    </div>
    {open && <nav className="mobile-links" aria-label="Mobile navigation" onClick={() => setOpen(false)}>
      <Link href="/#how-it-works">How it works</Link><Link href="/faq">FAQ</Link><Link href="/my-twin">My Audio Twin</Link><Link href="/privacy">Privacy</Link><Link href="/support">Support Audio Twin</Link>
    </nav>}
  </header>;
}
