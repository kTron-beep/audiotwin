import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function TwinStory({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) notFound();
  const { data: match } = await db().from('matches').select('submission_a_id,submission_b_id,share_a_opt_in,share_b_opt_in').eq('id', id).eq('status', 'confirmed').maybeSingle();
  if (!match || !match.share_a_opt_in || !match.share_b_opt_in) notFound();
  const { data: people } = await db().from('submissions').select('country').in('id', [match.submission_a_id, match.submission_b_id]);
  if (!people || people.length !== 2) notFound();
  return <main className="page twin-story-page"><article className="twin-story-card"><span className="page-label"><i className="status-dot"/> Twin signal confirmed</span><h1>Two cards. One connection.</h1><p className="lead">Someone in <strong>{people[0].country}</strong> found their Audio Twin in <strong>{people[1].country}</strong>.</p><div className="story-wave" aria-hidden="true">♫　〰　♫</div><p className="small">Both people chose to share this anonymous story.</p><Link className="btn" href="/find">Find your Audio Twin →</Link></article></main>;
}
