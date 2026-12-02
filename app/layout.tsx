import './globals.css';
export const metadata = { title: 'Audio Twin — find the person behind the card', description: 'Spotify showed you your Audio Twin. Now find the person behind the card.', openGraph: { title: 'Audio Twin', description: 'Spotify showed you your Audio Twin. Now find the person behind the card.', type: 'website' }, twitter: { card: 'summary_large_image' } };
export const viewport = { themeColor: '#0b0b0f', viewportFit: 'cover' as const };
export default function L({ children }: { children: React.ReactNode }) {
  return <html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1" /></head><body>{children}<footer style={{ textAlign: 'center', fontSize: '.75rem', color: '#888', padding: '0 20px 32px' }}>Fan-made. Not affiliated with, endorsed by, or connected to Spotify. · <a href="/about" style={{ color: '#aaa' }}>About &amp; privacy</a></footer></body></html>;
}
