export const metadata = { title: 'About & privacy — Audio Twin' };
export default function About() {
  return <main><p className="label">ABOUT</p><h1 style={{ fontSize: '2.4rem' }}>How Audio Twin works</h1>
    <p>Spotify Wrapped shows you a card describing your “Audio Twin”. Spotify doesn’t tell you who they are. Audio Twin is a free, fan-made site that introduces two people when each one’s card describes the other.</p>
    <h2>Matching</h2><p>Your card describes your twin; theirs describes you. We compare each card with the other person’s own country and birth year, and connect you only when both fit and no one else fits equally well. Unclear cases are held back, never guessed.</p>
    <h2>No guarantee</h2><p>It only works if your twin joins and their card details match what they enter. Some twins may never be found.</p>
    <h2>Your data</h2><p>No account. We store your card image, the card details you confirm, your birth year, country and the handles you choose. Nothing is public; handles are shown only to a confirmed match. Save your private link: it is the only way back in, and we can’t recover it. You can delete everything from that page at any time.</p>
    <p>Not affiliated with, endorsed by, or connected to Spotify.</p><a className="btn" href="/find">Find My Twin</a></main>;
}
