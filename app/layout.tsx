import './globals.css';
export const metadata = { title: 'Audio Twin — find the person behind the card', description: 'Spotify showed you your Audio Twin. Now find the person behind the card.' };
export default function L({ children }: { children: React.ReactNode }) {
  return <html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1" /></head><body>{children}</body></html>;
}
