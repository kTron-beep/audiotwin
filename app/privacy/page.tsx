import Link from 'next/link';
export const metadata = { title: 'Privacy Policy — Audio Twin', description: 'How Audio Twin handles card images, matching details, and social handles.' };
export default function Privacy() { return <main className="page article">
  <span className="page-label">Privacy</span><h1 style={{marginTop:12}}>Privacy policy</h1><p className="small">Updated December 2, 2026</p>
  <section className="article-card" style={{marginTop:28}}>
    <h2>1. What we collect</h2><p>Card country and age; your country and birth year; social handles; optional match email. No name, address, or Spotify login.</p>
    <h2>2. Screenshots</h2><p>EasyOCR reads screenshots on our server. Images are stored privately in Supabase and can be deleted from your status page. Check OCR results for mistakes.</p>
    <h2>3. How we use data</h2><p>We use your details to find reciprocal matches. The public audience widget may show the latest search by country and aggregate search counts for each country, including countries with one entry. It never shows names or handles or exact locations. Its “vibe bounty” is fictional and for fun. We don’t sell data or use it for ads.</p>
    <h2>4. Matching and sharing</h2><p>Handles are shared only after a confirmed match and mutual consent. A public match story shows only both countries, and only if both matched people opt in. Email is used only for match alerts; Resend delivers the message.</p>
    <h2>5. Cookies</h2><p>A random cookie estimates unique visitors; we store a one-way hash, not your IP. A separate secure, HttpOnly cookie keeps your private status link available through “My Audio Twin” on this browser for up to 400 days. Vercel may process IPs for hosting and rate limits. Clearing cookies or changing devices may count you again. No ads.</p>
    <h2>6. Deletion</h2><p>Use your private status link to view or delete your entry, image, email, and handles. Deleting your entry also clears the saved status link. Lost your link? <a className="section-link" href="mailto:privacy@audiotwin.app">Contact us</a>.</p>
    <h2>7. Independent project</h2><p>Audio Twin is fan made and not affiliated with Spotify.</p>
  </section>
  <p style={{marginTop:24}}><Link className="btn" href="/find">Find My Twin</Link></p>
</main>; }
