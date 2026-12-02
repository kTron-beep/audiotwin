import Link from 'next/link';
export const metadata = { title: 'Privacy Policy — Audio Twin', description: 'How Audio Twin handles card images, matching details, and social handles.' };
export default function Privacy() { return <main className="page article">
  <span className="page-label">Legal & privacy</span><h1 style={{marginTop:12}}>Privacy policy</h1><p className="small">Last updated: December 2, 2026 · Built for privacy first reciprocal matching.</p>
  <section className="article-card" style={{marginTop:28}}>
    <h2>1. Information collected</h2><p>When you submit an entry, we store the country, age, zodiac sign and listening time shown on the Audio Twin card, your own country and birth year, and the social handles you choose to provide. Instagram is required by the current entry form; other handles are optional. We do not ask for your legal name, home address, or Spotify login.</p>
    <h2>2. Screenshot reading and storage</h2><p>If you upload a screenshot, it is sent to Google Gemini to read the Audio Twin card details. On Google’s free Gemini API tier, submitted content may be used to improve Google products; check Google’s current terms for details. The screenshot is stored in private Supabase storage so you can view it from your private status page. It is not publicly listed. You can delete your entry and image from that page.</p>
    <h2>3. Why information is used</h2><p>Your submission details are used to check whether another listener’s card matches your profile while your card matches theirs. We do not sell or rent your information or use it for advertising.</p>
    <h2>4. Reciprocal matching and social handles</h2><p>A match is confirmed only when both cards fit the other person’s profile and the match is unambiguous. Social handles are not public or searchable. They are shown to the other participant only after a confirmed reciprocal match; both participants consent to that sharing when they submit.</p>
    <h2>5. Storage and deletion</h2><p>There are no user accounts. Keep your private status link: it is the way to view and delete your entry. Deleting removes your submission, image and handles. If you lose the private link, contact <a className="section-link" href="mailto:privacy@audiotwin.app">privacy@audiotwin.app</a>.</p>
    <h2>6. Independent project</h2><p>Audio Twin is an independent fan made project and is not affiliated with, endorsed by, or connected to Spotify.</p>
  </section>
  <p style={{marginTop:24}}><Link className="btn" href="/find">Find My Twin</Link></p>
</main>; }
