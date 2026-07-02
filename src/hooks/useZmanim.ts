/**
 * Zmanim hooks — location-aware halachic times with a live "next zman"
 * countdown that refreshes every 30s.
 */
import { useEffect, useMemo, useState } from 'react';
import { JERUSALEM, useUserStore } from '../stores/userStore';
import { getDayZmanim, type DayZmanim } from '../services/zmanim';
import { getHebrewDate, getShabbatInfo, type HebrewDateInfo, type ShabbatInfo } from '../services/hebcal';

/** The active location — falls back to Jerusalem before onboarding completes */
export function useLocation() {
  const location = useUserStore((s) => s.location);
  return location ?? JERUSALEM;
}

export function useDayZmanim(date?: Date): DayZmanim {
  const location = useLocation();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(interval);
  }, []);

  return useMemo(
    () => getDayZmanim(location, date ?? now, now),
    [location, date, now]
  );
}

export function useHebrewToday(): HebrewDateInfo {
  return useMemo(() => getHebrewDate(new Date()), []);
}

export function useShabbatInfo(): ShabbatInfo {
  const location = useLocation();
  return useMemo(() => getShabbatInfo(location), [location]);
}
