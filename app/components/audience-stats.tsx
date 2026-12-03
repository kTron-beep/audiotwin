'use client';

import { useEffect, useRef, useState } from 'react';
import type { AudienceStatsData } from './visitor-tracker';

const format = new Intl.NumberFormat('en');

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
    {stats.countrySignals.length > 0 && <div className="signal-map"><div className="signal-map-heading"><span className="page-label">Anonymous signal map</span><small>Countries with 5+ searches</small></div><div className="signal-country-list">{stats.countrySignals.map((signal, index) => <span className="signal-country" key={signal.country} style={{'--signal-delay': `${index * 110}ms`} as React.CSSProperties}><i aria-hidden="true"/><span>{signal.country}</span><b>{format.format(signal.count)} searches</b></span>)}</div></div>}
  </section>;
}
