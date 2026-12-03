'use client';

import { useEffect, useRef, useState } from 'react';
import type { AudienceStatsData } from './visitor-tracker';

const format = new Intl.NumberFormat('en');

const countryCenters: Record<string, [number, number]> = {
  'American Samoa': [-170, -14], Andorra: [1.6, 42.5], Anguilla: [-63, 18.2], Antarctica: [0, -82], 'Ascension Island': [-14.4, -7.9], Bermuda: [-64.7, 32.3], 'Bouvet Island': [3.4, -54.4], 'British Indian Ocean Territory': [72.4, -7.3], 'British Virgin Islands': [-64.6, 18.4], 'Canary Islands': [-15.5, 28.3], 'Caribbean Netherlands': [-68.3, 12.2], 'Cayman Islands': [-81.2, 19.3], 'Ceuta & Melilla': [-5.3, 35.9], 'Christmas Island': [105.6, -10.5], Clipperton: [-109, 10.3], 'Cocos (Keeling) Islands': [96.8, -12.1], 'Cook Islands': [-159.8, -21.2], 'Diego Garcia': [72.4, -7.3], 'Falkland Islands': [-59, -51.7], 'Faroe Islands': [-6.9, 62], 'French Guiana': [-53, 4], 'French Polynesia': [-149, -17.7], 'French Southern Territories': [69, -49], Grenada: [-61.7, 12.1], Guadeloupe: [-61.5, 16.2], Guam: [144.8, 13.4], Guernsey: [-2.6, 49.5], 'Heard & McDonald Islands': [73.5, -53], 'Hong Kong SAR China': [114.2, 22.3], 'Isle of Man': [-4.5, 54.2], Jersey: [-2.1, 49.2], Kiribati: [-157, 1.4], 'Macao SAR China': [113.5, 22.2], 'Marshall Islands': [171, 7], Martinique: [-61, 14.6], Mayotte: [45.2, -12.8], Montserrat: [-62.2, 16.7], Nauru: [166.9, -0.5], Nicaragua: [-85, 13], Niue: [-169.9, -19], 'Norfolk Island': [167.9, -29], 'Northern Mariana Islands': [145.7, 15.2], 'Outlying Oceania': [165, -10], Palau: [134.6, 7.5], 'Palestinian Territories': [35.2, 31.9], 'Pitcairn Islands': [-130.1, -25], 'Puerto Rico': [-66.5, 18.2], Réunion: [55.5, -21.1], Samoa: [-172, -13.8], 'San Marino': [12.45, 43.9], Sark: [-2.35, 49.4], 'South Georgia & South Sandwich Islands': [-36.5, -54.5], 'St. Barthélemy': [-62.8, 17.9], 'St. Helena': [-5.7, -15.9], 'St. Kitts & Nevis': [-62.7, 17.3], 'St. Lucia': [-60.9, 13.9], 'St. Martin': [-63.05, 18.1], 'St. Pierre & Miquelon': [-56.3, 46.8], 'St. Vincent & Grenadines': [-61.2, 13.2], 'Svalbard & Jan Mayen': [18, 78], Tokelau: [-172, -9], 'Trinidad & Tobago': [-61.2, 10.5], 'Tristan da Cunha': [-12.3, -37.1], 'Turks & Caicos Islands': [-71.8, 21.7], Tuvalu: [179, -8], 'U.S. Outlying Islands': [-160, 10], 'U.S. Virgin Islands': [-64.8, 18.3], 'Wallis & Futuna': [-176.2, -13.3], 'Western Sahara': [-13, 24], 'Åland Islands': [19.9, 60.2],
  Afghanistan: [67, 33], Albania: [20, 41], Algeria: [2, 28], Angola: [18, -12], 'Antigua & Barbuda': [-61.8, 17.1], Argentina: [-64, -35], Armenia: [45, 40], Aruba: [-70, 12.5], Austria: [14, 47.5], Azerbaijan: [48, 40], Bahamas: [-77, 25], Bahrain: [50.5, 26], Bangladesh: [90, 24], Barbados: [-59.5, 13.2], Belarus: [28, 53], Belgium: [4, 51], Belize: [-88.7, 17.2], Benin: [2.3, 9.5], Bhutan: [90.5, 27.5], Bolivia: [-64, -17], 'Bosnia & Herzegovina': [17.8, 44], Botswana: [24, -22], Brunei: [114.7, 4.5], Bulgaria: [25, 42.7], 'Burkina Faso': [-2, 12], Burundi: [29.9, -3.5], Cambodia: [105, 13], Cameroon: [12, 6], 'Cape Verde': [-24, 16], 'Central African Republic': [20.9, 6.6], Chad: [19, 15], Comoros: [44.3, -12.2], 'Congo - Brazzaville': [15.3, -1], 'Congo - Kinshasa': [23.7, -3], 'Costa Rica': [-84, 10], Croatia: [16, 45], Cuba: [-79, 22], Curaçao: [-69, 12.2], Cyprus: [33, 35], Czechia: [15.5, 49.8], 'Côte d’Ivoire': [-5.5, 7.5], Djibouti: [43, 11.8], Dominica: [-61.4, 15.4], 'Dominican Republic': [-70, 19], Ecuador: [-78.5, -1.5], 'El Salvador': [-89, 13.8], 'Equatorial Guinea': [10.3, 1.7], Eritrea: [39, 15], Estonia: [25.5, 58.7], Eswatini: [31.5, -26.5], Fiji: [178, -18], Finland: [26, 64], Gabon: [11.6, -1], Georgia: [43.5, 42], Ghana: [-2, 8], Gibraltar: [-5.35, 36.1], Guatemala: [-90, 15.5], Guinea: [-10, 10], 'Guinea-Bissau': [-15, 12], Guyana: [-59, 5], Haiti: [-72.7, 19], Honduras: [-86.5, 15], Hungary: [19, 47], Iceland: [-19, 65], Iran: [53, 32], Iraq: [44, 33], Israel: [35, 31.5], Jamaica: [-77.3, 18.1], Jordan: [36, 31], Kazakhstan: [67, 48], Kuwait: [47.5, 29.3], Kyrgyzstan: [75, 41], Laos: [103, 18], Latvia: [25, 57], Lebanon: [35.8, 33.9], Lesotho: [28.2, -29.5], Liberia: [-9.3, 6.5], Libya: [18, 27], Liechtenstein: [9.5, 47.2], Lithuania: [24, 55], Luxembourg: [6.1, 49.8], Madagascar: [47, -19], Malawi: [34, -13], Maldives: [73, 3], Mali: [-4, 17], Malta: [14.4, 35.9], Mauritania: [-10, 20], Mauritius: [57.5, -20.2], Moldova: [29, 47], Monaco: [7.4, 43.7], Mongolia: [103, 46], Montenegro: [19.3, 42.7], Mozambique: [35, -18], Myanmar: [96, 21], Namibia: [18, -22], Nepal: [84, 28], Niger: [9, 17], 'North Macedonia': [21.7, 41.6], Oman: [57, 21], 'Papua New Guinea': [145, -6], Paraguay: [-58, -23], Qatar: [51, 25], Romania: [25, 46], 'Saudi Arabia': [45, 24], Serbia: [21, 44], Seychelles: [55.5, -4.6], 'Sierra Leone': [-11.8, 8.5], Slovakia: [19.5, 48.7], Slovenia: [14.8, 46.1], Somalia: [46, 6], 'South Sudan': [31, 7], 'Sri Lanka': [80.7, 7], Sudan: [30, 13], Suriname: [-56, 4], Syria: [38, 35], 'São Tomé & Príncipe': [6.6, 0.2], Tajikistan: [71, 39], 'Timor-Leste': [126, -8.8], Togo: [1, 8], Tonga: [-175, -21], Tunisia: [9, 34], Turkmenistan: [59, 40], 'United Arab Emirates': [54, 24], Uruguay: [-56, -33], Uzbekistan: [64, 41], Vanuatu: [167, -16], 'Vatican City': [12.45, 41.9], Yemen: [48, 15], Zambia: [27, -13], Zimbabwe: [30, -19],
  'United States': [-98, 39], Canada: [-106, 57], Mexico: [-102, 23], Brazil: [-52, -10], Chile: [-71, -30], Colombia: [-74, 4], Peru: [-75, -9], Venezuela: [-66, 8],
  'United Kingdom': [-3, 55], Ireland: [-8, 53], France: [2, 47], Spain: [-4, 40], Portugal: [-8, 39], Germany: [10, 51], Italy: [12, 42], Netherlands: [5, 52], Switzerland: [8, 47], Sweden: [15, 62], Norway: [10, 62], Denmark: [10, 56], Poland: [19, 52], Ukraine: [32, 49], Türkiye: [35, 39], Greece: [22, 39], Russia: [90, 61],
  Nigeria: [8, 9], Gambia: [-16, 13], Senegal: [-14, 15], Kenya: [38, 0], Uganda: [32, 1], Ethiopia: [40, 9], Tanzania: [35, -6], Rwanda: [30, -2], 'South Africa': [24, -29], Egypt: [30, 27], Morocco: [-7, 32],
  India: [79, 22], Pakistan: [69, 30], China: [104, 35], Japan: [138, 37], 'South Korea': [128, 36], 'North Korea': [127, 40], Taiwan: [121, 24], Indonesia: [118, -2], Philippines: [122, 12], Thailand: [101, 16], Vietnam: [106, 16], Malaysia: [102, 4], Singapore: [104, 1], Australia: [134, -25], 'New Zealand': [172, -41],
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
    <div className="signal-map-heading"><div><span className="page-label">Anonymous signal map</span><small>Every country signal appears after its first search</small></div><span className="signal-map-live"><i/> LIVE</span></div>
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
  const firstSignal = stats.latestSearch && stats.countrySignals.find(signal => signal.country === stats.latestSearch?.from)?.count === 1;
  const searchActivity = firstSignal
    ? `We received the first signal from ${stats.latestSearch!.from}! The search is on.`
    : stats.latestSearch
      ? `Search signal: someone in ${stats.latestSearch.from} is looking for a twin in ${stats.latestSearch.to}. Bounty: ${format.format(stats.latestSearch.bounty)} vibe points, just for fun.`
      : 'A new twin search could light up the board next.';
  const milestone = [1000, 500, 250, 100, 50, 25, 10].find(value => stats.totalSearches >= value);
  const activity = [
    `${format.format(stats.totalVisitors)} curious listeners have tuned in.`,
    stats.joinedLast10Minutes ? joinSentence : 'A quiet moment on the dial. Your twin could be next.',
    stats.latestMatch ? `Twin signal: someone in ${stats.latestMatch.from} found their twin in ${stats.latestMatch.to}.` : 'The first twin story is still waiting to drop.',
    searchActivity,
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
