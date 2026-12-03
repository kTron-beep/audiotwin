import Link from 'next/link';
import AudienceStats from './components/audience-stats';
import InviteShare from './components/invite-share';

const questions = [
  ['What is an Audio Twin?', 'A listener described by your Spotify Wrapped card.'],
  ['How does matching work?', 'You both join, and both cards must match. No random pairings.'],
  ['What if my twin has not joined?', 'Your entry waits. Share your private link to help them find you.'],
];

export default function Home() {
  return <main>
    <section className="page hero">
      <div className="hero-copy">
        <span className="page-label"><i className="status-dot" /> Spotify Wrapped · Audio Twin</span>
        <h1>Spotify found your Audio Twin. Meet them.</h1>
        <p className="lead">Share your card. Find the person behind it.</p>
        <div className="hero-actions"><Link className="btn" href="/find">Find My Twin <span aria-hidden="true">→</span></Link><a className="btn btn-secondary" href="#how-it-works">How it works</a></div>
        <div className="trust-row"><span className="trust-pill">✓ Two way matching</span><span className="trust-pill">⌑ No random pairings</span><span className="trust-pill">♢ Private by design</span></div>
        <a className="hero-support" href="https://www.paypal.com/ncp/payment/MVWXQ5JPTT7LJ" target="_blank" rel="noopener noreferrer"><span className="hero-support-icon" aria-hidden="true">♡</span><span className="hero-support-copy"><strong>Enjoying Audio Twin?</strong><small>Buy us a coffee · completely optional</small></span><span className="hero-support-arrow" aria-hidden="true">↗</span></a>
      </div>
      <div className="hero-art" aria-label="Two real Audio Twin cards, one for Uganda and one for The Gambia">
        <div className="hero-glow" />
        <div className="actual-card-pair">
          <figure className="actual-card"><img src="/images/twin-uganda.jpg" alt="Audio Twin card for someone in Kampala, Uganda, age 21, Sagittarius"/><figcaption>Uganda · sample card</figcaption></figure>
          <div className="signal" aria-hidden="true"><i className="wave" style={{height:18}}/><i className="wave" style={{height:34}}/><i className="wave" style={{height:24}}/><i className="wave" style={{height:40}}/><i className="wave" style={{height:19}}/></div>
          <figure className="actual-card"><img src="/images/twin-gambia.jpg" alt="Audio Twin card for someone in Banjul, The Gambia, age 21, Scorpio"/><figcaption>The Gambia · sample card</figcaption></figure>
        </div>
      </div>
    </section>

    <AudienceStats />
    <InviteShare />

    <section id="how-it-works" className="page section">
      <div className="section-head"><span className="page-label">How it works</span><h2>Find your Audio Twin</h2></div>
      <div className="steps">
        {[['01','Add their card','Upload or type it in.'],['02','Add your details','Choose how your twin can reach you.'],['03','Match','Both cards need to line up.']].map(([n,t,b])=><article className="surface-card" key={n}><div className="step-num">{n}</div><h3>{t}</h3><p>{b}</p></article>)}
      </div>
    </section>

    <section className="page section">
      <div className="section-head"><span className="page-label">Real people. Real matches.</span><h2>No guesses. Both sides must match.</h2></div>
      <div className="why-grid">
        {[['↔','Two way','Both cards must match.'],['⊘','No guessing','No random pairings.'],['◇','Private','Handles show after a match.'],['♡','Free','Always optional to support.']].map(([icon,title,body])=><article className="info-card" key={title}><div className="info-icon" aria-hidden="true">{icon}</div><div><h3>{title}</h3><p>{body}</p></div></article>)}
      </div>
    </section>

    <section className="page section faq-preview">
      <div className="section-head"><span className="page-label">FAQ</span><h2>Common questions</h2><p><Link className="section-link" href="/faq">View all questions →</Link></p></div>
      {questions.map(([q,a])=><details className="faq-row" key={q}><summary>{q}<span aria-hidden="true">＋</span></summary><p>{a}</p></details>)}
    </section>
  </main>;
}
