'use client';

import { useEffect, useState } from 'react';
import type { AudienceStatsData } from './visitor-tracker';

const format = new Intl.NumberFormat('en');

export default function AudienceStats() {
  const [stats, setStats] = useState<AudienceStatsData | null>(null);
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

  if (!stats) return null;
  return <section className="page audience-section" aria-label="Audio Twin community activity">
    <div className="audience-stats">
      <div className="audience-intro"><span className="page-label"><i className="status-dot"/> The search is alive</span><p>Listeners are finding their way here.</p></div>
      <div className="audience-metric"><strong>{format.format(stats.totalVisitors)}</strong><span>visitors overall</span><small>Approx. unique browsers or devices</small></div>
      <div className="audience-metric audience-recent"><strong>{format.format(stats.joinedLast10Minutes)}</strong><span>joined in the last 10 minutes</span><small>Refreshes every 30 seconds</small></div>
    </div>
  </section>;
}
