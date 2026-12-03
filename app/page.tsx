import Link from 'next/link';
import AudienceStats from './components/audience-stats';

const questions = [
  ['What is an Audio Twin?', 'In Spotify Wrapped, an Audio Twin card describes another listener through details like country, age, zodiac sign, and peak listening time.'],
  ['How does matching work?', 'Both people need to join, and each person’s card must fit the other person’s profile. Audio Twin never assigns random matches.'],
  ['What if my twin has not joined?', 'Your submission stays queued. You can share your private status page to help your twin find the project.'],
];

export default function Home() {
  return <main>
    <section className="page hero">
      <div className="hero-copy">
        <span className="page-label"><i className="status-dot" /> Spotify Wrapped · Audio Twin</span>
        <h1>Spotify found your Audio Twin. Now let’s find them.</h1>
        <p className="lead">Somewhere out there, someone listens to music just like you. Share your Audio Twin card and let’s help you find each other.</p>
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

    <section id="how-it-works" className="page section">
      <div className="section-head"><span className="page-label">A little signal, a real connection</span><h2>Three steps to find your Audio Twin</h2><p className="lead">Your card gives us the clues. Matching only happens when both sides line up.</p></div>
      <div className="steps">
        {[['01','Share your card','Upload a screenshot. Free on-device text recognition can prefill card details for you to check, or enter them yourself.'],['02','Tell us about you','Add your country, birth year and the social handle you want to share if a reciprocal match is confirmed.'],['03','Find each other','We look for a genuine two way match. Both cards have to describe the other person.']].map(([n,t,b])=><article className="surface-card" key={n}><div className="step-num">{n}</div><h3>{t}</h3><p>{b}</p></article>)}
      </div>
    </section>

    <section className="page section">
      <div className="section-head"><span className="page-label">No guesses. Just the right person.</span><h2>Not just someone similar. Your actual twin.</h2><p className="lead">A match only happens when your Audio Twin card fits their details and theirs fits yours.</p></div>
      <div className="why-grid">
        {[['↔','Genuine two way matching','Both people’s profiles and cards need to align in both directions.'],['⊘','No random assignments','If your twin has not joined yet, we say so. We never fake a match.'],['◇','Private submissions','Your social handles stay hidden until a confirmed match.'],['♡','Free to use','No paywalls or premium tiers.']].map(([icon,title,body])=><article className="info-card" key={title}><div className="info-icon" aria-hidden="true">{icon}</div><div><h3>{title}</h3><p>{body}</p></div></article>)}
      </div>
    </section>

    <section className="page section faq-preview">
      <div className="section-head"><span className="page-label">FAQ</span><h2>Common questions</h2><p><Link className="section-link" href="/faq">View all questions →</Link></p></div>
      {questions.map(([q,a])=><details className="faq-row" key={q}><summary>{q}<span aria-hidden="true">＋</span></summary><p>{a}</p></details>)}
    </section>
  </main>;
}
