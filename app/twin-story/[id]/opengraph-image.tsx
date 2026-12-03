import { ImageResponse } from 'next/og';
import { db } from '@/lib/db';

export const runtime = 'nodejs';
export const alt = 'Two Audio Twin cards found each other';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return card('Two cards. One connection.', 'Find your Audio Twin');
  }
  const { data: match } = await db().from('matches').select('submission_a_id,submission_b_id,share_a_opt_in,share_b_opt_in').eq('id', id).eq('status', 'confirmed').maybeSingle();
  if (!match?.share_a_opt_in || !match?.share_b_opt_in) return card('Two cards. One connection.', 'Find your Audio Twin');
  const { data: people } = await db().from('submissions').select('country').in('id', [match.submission_a_id, match.submission_b_id]);
  if (!people || people.length !== 2) return card('Two cards. One connection.', 'Find your Audio Twin');
  return card(`${people[0].country}  ↔  ${people[1].country}`, 'Twin signal confirmed');
}

function card(title: string, eyebrow: string) {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '54px 64px', color: 'white', background: 'radial-gradient(ellipse at 18% 100%, rgba(0,240,132,.30), transparent 45%), radial-gradient(ellipse at 88% 0%, rgba(116,92,255,.24), transparent 40%), #090b0a', fontFamily: 'sans-serif', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', backgroundImage: 'radial-gradient(rgba(255,255,255,.16) .7px, transparent .7px)', backgroundSize: '5px 5px', opacity: .18 }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 24, fontWeight: 700, letterSpacing: 1, color: '#c8ffd9' }}><span style={{ width: 15, height: 15, borderRadius: 20, background: '#3cf28b', boxShadow: '0 0 24px #3cf28b' }} /> AUDIO TWIN</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22, position: 'relative' }}>
        <div style={{ fontSize: 23, color: '#87f5b1', textTransform: 'uppercase', letterSpacing: 4 }}>{eyebrow}</div>
        <div style={{ fontSize: title.length > 32 ? 60 : 76, lineHeight: 1.08, fontWeight: 800, letterSpacing: -3, maxWidth: 1080 }}>{title}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 12 }}><div style={{ width: 56, height: 3, background: '#39ed89', borderRadius: 9 }} /><div style={{ display: 'flex', gap: 7, alignItems: 'center', height: 44 }}>{[18, 32, 23, 42, 26, 36, 16, 29, 40, 21, 33, 18].map((height, index) => <span key={index} style={{ height, width: 5, borderRadius: 9, background: index % 3 === 1 ? '#a996ff' : '#48f495' }} />)}</div><div style={{ width: 56, height: 3, background: '#a996ff', borderRadius: 9 }} /></div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'rgba(255,255,255,.68)', fontSize: 21 }}><span>Two cards. One connection.</span><span style={{ color: '#c8ffd9' }}>Find yours at Audio Twin ↗</span></div>
    </div>,
    { ...size },
  );
}
