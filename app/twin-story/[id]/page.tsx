import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return {
    title: 'An Audio Twin story',
    description: 'Two cards found each other. Find your Audio Twin.',
    openGraph: {
      title: 'Two cards. One connection.',
      description: 'A mutual Audio Twin match story. Find yours.',
      images: [{ url: `/twin-story/${id}/opengraph-image`, width: 1200, height: 630, alt: 'Audio Twin match card showing the two countries' }],
    },
    twitter: { card: 'summary_large_image', title: 'Two cards. One connection.', description: 'A mutual Audio Twin match story. Find yours.', images: [`/twin-story/${id}/opengraph-image`] },
  };
}

export default async function TwinStory({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) notFound();
  const { data: match } = await db().from('matches').select('submission_a_id,submission_b_id,share_a_opt_in,share_b_opt_in').eq('id', id).eq('status', 'confirmed').maybeSingle();
  if (!match || !match.share_a_opt_in || !match.share_b_opt_in) notFound();
  const { data: people } = await db().from('submissions').select('country').in('id', [match.submission_a_id, match.submission_b_id]);
  if (!people || people.length !== 2) notFound();
  return <main className="page twin-story-page"><article className="twin-story-card"><span className="page-label"><i className="status-dot"/> Twin signal confirmed</span><h1>Two cards. One connection.</h1><p className="lead">Someone in <strong>{people[0].country}</strong> found their Audio Twin in <strong>{people[1].country}</strong>.</p><div className="story-wave" aria-hidden="true">♫　〰　♫</div><p className="small">Both people chose to share this anonymous story.</p><img className="match-share-image" src={`/twin-story/${id}/opengraph-image`} alt={`Share card: ${people[0].country} and ${people[1].country} found their Audio Twin match`}/><p className="small">This card is ready to share. Your names and profile details stay private.</p><Link className="btn" href="/find">Find your Audio Twin →</Link></article></main>;
}
