'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export type AudienceStatsData = {
  totalVisitors: number;
  joinedLast10Minutes: number;
  peopleMatched: number;
  totalSearches: number;
  latestMatch: { from: string; to: string } | null;
  latestSearch: { from: string; to: string; bounty: number } | null;
  countrySignals: { country: string; count: number }[];
  visitorIncrement?: number;
};

export default function VisitorTracker() {
  const pathname = usePathname();
  useEffect(() => {
    let active = true;
    fetch('/api/stats', { method: 'POST', cache: 'no-store' })
      .then(async response => {
        if (!response.ok) return;
        const stats = await response.json() as AudienceStatsData;
        if (active) window.dispatchEvent(new CustomEvent('audiotwin:audience-stats', { detail: stats }));
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [pathname]);
  return null;
}
