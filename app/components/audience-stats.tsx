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

function SignalWorldMap({ signals }: { signals: { country: string; count: number }[] }) {
  const markers = signals.flatMap(signal => { const center = countryCenters[signal.country]; return center ? [{ ...signal, x: 37 + (center[0] + 180) / 360 * 1325, y: 75 + (80 - center[1]) / 140 * 600 }] : []; });
  const unplaced = signals.filter(signal => !countryCenters[signal.country]);
  const placements: { country: string; label: string; width: number; x: number; y: number; side: number }[] = [];
  for (const point of markers) {
    const label = `${point.country} · ${format.format(point.count)}`;
    const width = Math.max(92, label.length * 11 + 16);
    let best: (typeof placements)[number] & { score: number } | null = null;
    for (const side of [1, -1]) for (const offset of [0, -28, 28, -56, 56, -84, 84]) {
      const x = Math.max(8, Math.min(1366 - width - 8, side > 0 ? point.x + 15 : point.x - width - 15));
      const y = Math.max(8, Math.min(740, point.y + offset - 10));
      let score = Math.abs(offset) * 0.12;
      for (const placed of placements) {
        const overlapX = Math.max(0, Math.min(x + width, placed.x + placed.width) - Math.max(x, placed.x));
        const overlapY = Math.max(0, Math.min(y + 20, placed.y + 20) - Math.max(y, placed.y));
        score += overlapX * overlapY * 100;
      }
      for (const other of markers) {
        if (other.country !== point.country && other.x >= x - 7 && other.x <= x + width + 7 && other.y >= y - 7 && other.y <= y + 27) score += 10000;
      }
      if (!best || score < best.score) best = { country: point.country, label, width, x, y, side, score };
    }
    if (best) placements.push(best);
  }
  return <div className="signal-map">
    <div className="signal-map-heading"><div><span className="page-label">Anonymous signal map</span><small>Country-level activity · shown after 5+ searches</small></div><span className="signal-map-live"><i/> LIVE</span></div>
    <div className="signal-map-visual">
      <div className="world-map-art">
        <img className="world-map-image" src="/images/dottedworldmap.png" alt="" aria-hidden="true"/>
        <svg className="world-map-svg" viewBox="0 0 1366 768" role="img" aria-label={`World map with approximate country-center signals for ${markers.map(marker => marker.country).join(', ') || 'no countries yet'}.` }>
          <defs><radialGradient id="map-glow"><stop stopColor="#45f59a" stopOpacity=".72"/><stop offset="1" stopColor="#45f59a" stopOpacity="0"/></radialGradient></defs>
          {markers.map((point, index) => {
            const placement = placements.find(label => label.country === point.country)!;
            return <g key={point.country} className="map-signal" style={{'--signal-delay': `${index * 180}ms`} as React.CSSProperties}>
              <title>{`${point.country}: ${format.format(point.count)} searches; approximate country center`}</title>
              <circle cx={point.x} cy={point.y} r={Math.min(40, 17 + Math.sqrt(point.count) * 2.2)} fill="url(#map-glow)"/><circle className="map-pulse" cx={point.x} cy={point.y} r="10"/><circle className="map-dot" cx={point.x} cy={point.y} r="5"/>
              <line className="map-label-line" x1={point.x} y1={point.y} x2={placement.side > 0 ? placement.x : placement.x + placement.width} y2={placement.y + 10}/>
              <rect className="map-label-bg" x={placement.x} y={placement.y} width={placement.width} height="20" rx="6"/>
              <text className="map-label-text" x={placement.x + 8} y={placement.y + 14}>{placement.label}</text>
            </g>;
          })}
        </svg>
      </div>
      {markers.length === 0 && <p className="map-empty">Signals appear here as more listeners join.</p>}
    </div>
    {unplaced.length > 0 && <p className="map-unplaced">Also active: {unplaced.map(signal => `${signal.country} (${format.format(signal.count)})`).join(' · ')}</p>}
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
