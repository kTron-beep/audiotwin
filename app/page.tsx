export default function Home() {
  const donate = process.env.NEXT_PUBLIC_DONATE_URL;
  return <main>
    <p className="label">THE PERSON SPOTIFY MATCHED YOU WITH</p>
    <h1>Your other half is out there.</h1>
    <p>Spotify showed you your Audio Twin. Now find the person behind the card.</p>
    <div className="row"><a className="btn" href="/find">Find My Twin</a><a className="btn alt" href="#how">How It Works</a></div>
    <h2 id="how">How it works</h2>
    {['Upload your Audio Twin card.', 'Wait for your counterpart to join.', 'Meet the person Spotify matched you with.'].map((t, i) =>
      <div className="card" key={i}><b style={{ color: 'var(--g)' }}>{i + 1}</b>&nbsp; {t}</div>)}
    <h2>Will it find my twin?</h2>
    <p>Only if your twin joins too, so share this with friends. We can’t promise a match. Until then your entry waits, and you can check it any time.</p>
    <h2>Why two cards?</h2>
    <p>Your card describes <i>them</i>, and theirs describes <i>you</i>. We only connect two people when each card fits the other person’s details, so a match is a true pair, not a lookalike. Socials are shared only with a confirmed match.</p>
    {donate && <div className="card glow"><h2 style={{ margin: 0 }}>Help keep the music playing.</h2>
      <p>Audio Twin is free for everyone. If you enjoy using it, a small donation helps us keep the platform running.</p>
      <a className="btn alt" href={donate} rel="noopener">Donate</a></div>}
  </main>;
}
