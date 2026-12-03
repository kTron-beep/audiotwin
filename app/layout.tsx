import './globals.css';
import SiteHeader from './components/site-header';
import SiteFooter from './components/site-footer';
import VisitorTracker from './components/visitor-tracker';
import CoffeeSupport from './components/coffee-support';
export const metadata = { metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://audiotwin.vercel.app'), title: 'Audio Twin — find the person behind the card', description: 'Spotify showed you your Audio Twin. Now find the person behind the card.', icons: { icon: [{ url: '/images/audio-twin-logo.png', type: 'image/png' }], shortcut: '/images/audio-twin-logo.png', apple: '/images/audio-twin-logo.png' }, openGraph: { title: 'Audio Twin', description: 'Spotify showed you your Audio Twin. Now find the person behind the card.', type: 'website' }, twitter: { card: 'summary_large_image' } };
export const viewport = { themeColor: '#080808', viewportFit: 'cover' as const };
export default function L({ children }: { children: React.ReactNode }) {
  return <html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1" /></head><body><VisitorTracker /><SiteHeader />{children}<SiteFooter /><CoffeeSupport /></body></html>;
}
