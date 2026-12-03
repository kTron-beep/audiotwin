'use client';

import { useEffect, useRef, useState } from 'react';
import type { AudienceStatsData } from './visitor-tracker';

const format = new Intl.NumberFormat('en');

const countryCenters: Record<string, [number, number]> = {
  'United States': [-98, 39], Canada: [-106, 57], Mexico: [-102, 23], Brazil: [-52, -10], Argentina: [-64, -35], Chile: [-71, -30], Colombia: [-74, 4], Peru: [-75, -9], Venezuela: [-66, 8],
  'United Kingdom': [-3, 55], Ireland: [-8, 53], France: [2, 47], Spain: [-4, 40], Portugal: [-8, 39], Germany: [10, 51], Italy: [12, 42], Netherlands: [5, 52], Belgium: [4, 51], Switzerland: [8, 47], Sweden: [15, 62], Norway: [10, 62], Denmark: [10, 56], Poland: [19, 52], Ukraine: [32, 49], Türkiye: [35, 39], Greece: [22, 39], Russia: [90, 61],
  Nigeria: [8, 9], Ghana: [-2, 8], Gambia: [-16, 13], Senegal: [-14, 15], Kenya: [38, 0], Uganda: [32, 1], Ethiopia: [40, 9], Tanzania: [35, -6], Rwanda: [30, -2], 'South Africa': [24, -29], Egypt: [30, 27], Morocco: [-7, 32], Algeria: [2, 28], Zimbabwe: [30, -19],
  India: [79, 22], Pakistan: [69, 30], Bangladesh: [90, 24], China: [104, 35], Japan: [138, 37], 'South Korea': [128, 36], 'North Korea': [127, 40], Taiwan: [121, 24], Indonesia: [118, -2], Philippines: [122, 12], Thailand: [101, 16], Vietnam: [106, 16], Malaysia: [102, 4], Singapore: [104, 1], Australia: [134, -25], 'New Zealand': [172, -41],
};

const continents: number[][][] = [
  [[-168,70],[-150,72],[-136,68],[-130,58],[-125,50],[-128,42],[-122,36],[-117,32],[-111,29],[-106,24],[-99,18],[-91,16],[-86,21],[-83,9],[-78,8],[-76,18],[-81,25],[-79,31],[-73,40],[-66,45],[-60,52],[-72,57],[-82,59],[-88,67],[-105,73],[-127,73],[-145,70],[-160,72]],
  [[-81,12],[-72,10],[-64,7],[-56,4],[-48,-2],[-39,-8],[-35,-15],[-42,-23],[-48,-29],[-52,-39],[-60,-49],[-68,-56],[-73,-47],[-75,-32],[-79,-18],[-81,-4]],
  [[-11,36],[-8,44],[-2,48],[4,52],[8,58],[17,59],[22,55],[29,60],[35,56],[42,48],[34,41],[28,36],[20,38],[15,35],[9,37],[3,36]],
  [[-18,36],[-5,37],[10,35],[25,32],[33,28],[40,12],[50,10],[44,-3],[40,-15],[34,-25],[27,-34],[18,-35],[12,-27],[9,-17],[3,-8],[-5,3],[-13,13],[-17,23]],
  [[35,42],[43,47],[54,50],[67,54],[78,58],[92,58],[108,60],[122,54],[137,50],[151,58],[166,62],[179,58],[178,43],[160,40],[145,36],[132,31],[123,23],[116,16],[108,8],[102,3],[96,9],[90,20],[83,8],[77,8],[72,20],[64,25],[57,24],[51,16],[45,12],[42,3],[38,-5],[34,-10],[30,-4],[35,8],[42,15],[40,25],[33,31]],
  [[112,-11],[126,-12],[137,-16],[151,-25],[153,-35],[145,-39],[132,-35],[119,-29],[113,-21]],
  [[-180,-72],[-130,-75],[-80,-73],[-30,-76],[20,-74],[80,-75],[140,-72],[180,-74],[180,-85],[-180,-85]],
];

function project(lon: number, lat: number) { return `${((lon + 180) / 360 * 900).toFixed(1)},${((90 - lat) / 180 * 430).toFixed(1)}`; }
function SignalWorldMap({ signals }: { signals: { country: string; count: number }[] }) {
  const markers = signals.flatMap(signal => { const center = countryCenters[signal.country]; return center ? [{ ...signal, x: (center[0] + 180) / 360 * 900, y: (90 - center[1]) / 180 * 430 }] : []; });
  return <div className="signal-map">
    <div className="signal-map-heading"><div><span className="page-label">Anonymous signal map</span><small>Country-level activity · shown after 5+ searches</small></div><span className="signal-map-live"><i/> LIVE</span></div>
    <div className="signal-map-visual">
      <svg className="world-map-svg" viewBox="0 0 900 430" role="img" aria-label={`World map showing ${markers.length} country signals. Exact locations are not shown.`}>
        <defs><pattern id="map-grid" width="90" height="53.75" patternUnits="userSpaceOnUse"><path d="M 90 0 L 0 0 0 53.75" fill="none" stroke="rgba(178,205,193,.12)" strokeWidth="1"/></pattern><radialGradient id="map-glow"><stop stopColor="#45f59a" stopOpacity=".24"/><stop offset="1" stopColor="#45f59a" stopOpacity="0"/></radialGradient></defs>
        <rect width="900" height="430" fill="url(#map-grid)"/>
        {continents.map((shape, index) => <polygon key={index} points={shape.map(([lon, lat]) => project(lon, lat)).join(' ')} className="world-continent"/>)}
        {markers.map((point, index) => <g key={point.country} className="map-signal" style={{'--signal-delay': `${index * 180}ms`} as React.CSSProperties}><title>{`${point.country}: ${format.format(point.count)} searches (approximate country center)`}</title><circle cx={point.x} cy={point.y} r={Math.min(34, 13 + Math.sqrt(point.count) * 2)} fill="url(#map-glow)"/><circle className="map-pulse" cx={point.x} cy={point.y} r="7"/><circle className="map-dot" cx={point.x} cy={point.y} r="3.5"/></g>)}
      </svg>
      {signals.length > 0 && <div className="map-legend">{signals.map(signal => <span key={signal.country}><i/>{signal.country}<b>{format.format(signal.count)}</b></span>)}</div>}
      {signals.length === 0 && <p className="map-empty">Signals appear here as more listeners join.</p>}
    </div>
    <p className="map-footnote">Dots mark approximate country centers, not individual people.</p>
  </div>;
}

function LiveMetric({ value, label, detail, className = '', initialIncrement = 0 }: { value: number; label: string; detail?: string; className?: string; initialIncrement?: number }) {
  const previous = useRef<number | null>(null);
  const sequence = useRef(0);
  const timer = useRef<number | null>(null);
  const [floating, setFloating] = useState<{ amount: number; id: number } | null>(null);
  useEffect(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    const old = previous.current;
    previous.current = value;
    const amount = Math.max(old === null ? 0 : value - old, initialIncrement);
    if (amount <= 0) return;
    sequence.current += 1;
    setFloating({ amount, id: sequence.current });
    timer.current = window.setTimeout(() => setFloating(null), 1500);
  }, [value, initialIncrement]);
  useEffect(() => () => { if (timer.current !== null) window.clearTimeout(timer.current); }, []);

  return <div className={`audience-metric ${className}`}>
    {floating && <b key={floating.id} className="audience-delta" aria-hidden="true">+{format.format(floating.amount)}</b>}
    <strong key={value} className="audience-count">{format.format(value)}</strong>
    <span>{label}</span>
    {detail && <small>{detail}</small>}
  </div>;
}

export default function AudienceStats() {
  const [stats, setStats] = useState<AudienceStatsData | null>(null);
  const [activityIndex, setActivityIndex] = useState(0);
  useEffect(() => {
    let active = true;
    const update = async () => {
      try {
        const response = await fetch('/api/stats', { cache: 'no-store' });
        if (response.ok && active) setStats(await response.json());
      } catch { /* Keep the widget hidden if stats are temporarily unavailable. */ }
    };
    const onTracked = (event: Event) => setStats((event as CustomEvent<AudienceStatsData>).detail);
    window.addEventListener('audiotwin:audience-stats', onTracked);
    const initial = setTimeout(() => void update(), 250);
    const interval = setInterval(() => void update(), 30000);
    return () => {
      active = false;
      clearTimeout(initial);
      clearInterval(interval);
      window.removeEventListener('audiotwin:audience-stats', onTracked);
    };
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => setActivityIndex(index => (index + 1) % 5), 6500);
    return () => window.clearInterval(interval);
  }, []);

  if (!stats) return null;
  const joinSentence = stats.joinedLast10Minutes === 1
    ? '1 person joined in the last 10 minutes. The signal is getting stronger.'
    : `${format.format(stats.joinedLast10Minutes)} people joined in the last 10 minutes. The signal is getting stronger.`;
  const milestone = [1000, 500, 250, 100, 50, 25, 10].find(value => stats.totalSearches >= value);
  const activity = [
    `${format.format(stats.totalVisitors)} curious listeners have tuned in.`,
    stats.joinedLast10Minutes ? joinSentence : 'A quiet moment on the dial. Your twin could be next.',
    stats.latestMatch ? `Twin signal: someone in ${stats.latestMatch.from} found their twin in ${stats.latestMatch.to}.` : 'The first twin story is still waiting to drop.',
    stats.latestSearch ? `Search signal: someone in ${stats.latestSearch.from} is looking for a twin in ${stats.latestSearch.to}. Bounty: ${format.format(stats.latestSearch.bounty)} vibe points, just for fun.` : 'A new twin search could light up the board next.',
    milestone ? `Milestone unlocked: ${format.format(milestone)} Audio Twin searches sent out.` : `${format.format(stats.totalSearches)} Audio Twin ${stats.totalSearches === 1 ? 'search has' : 'searches have'} been sent out.`,
  ];
  return <section className="page audience-section" aria-label="Audio Twin community activity">
    <div className="audience-stats">
      <div className="audience-intro"><span className="page-label"><i className="status-dot"/> The search is alive</span></div>
      <LiveMetric value={stats.totalVisitors} label="visitors overall" initialIncrement={stats.visitorIncrement ?? 0}/>
      <LiveMetric value={stats.joinedLast10Minutes} label="joined · 10 min" className="audience-recent"/>
      <LiveMetric value={stats.peopleMatched} label="people found their twin" detail={stats.latestMatch ? `Latest: ${stats.latestMatch.from} ↔ ${stats.latestMatch.to}` : 'The first match is waiting'} className="audience-match"/>
      <div className="audience-live-line"><i aria-hidden="true"/><span key={activityIndex}>{activity[activityIndex]}</span><b>LIVE</b></div>
    </div>
    <SignalWorldMap signals={stats.countrySignals}/>
  </section>;
}
