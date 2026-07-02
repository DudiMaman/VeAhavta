/**
 * Zmanim hooks — location-aware halachic times with a live "next zman"
 * countdown. The expensive kosher-zmanim day computation is memoized per
 * (location, day); only the cheap next/countdown derivation runs on the
 * 30-second tick.
 */
import { useEffect, useMemo, useState } from 'react';
import { JERUSALEM, useUserStore } from '../stores/userStore';
import { getZmanimForDate, type DayZmanim } from '../services/zmanim';
import { getHebrewDate, getShabbatInfo, type HebrewDateInfo, type ShabbatInfo } from '../services/hebcal';

/** The active location — falls back to Jerusalem before onboarding completes */
export function useLocation() {
  const location = useUserStore((s) => s.location);
  return location ?? JERUSALEM;
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/** Ticks every 30s so countdowns stay live */
function useNow(intervalMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(interval);
  }, [intervalMs]);
  return now;
}

/**
 * Device-local day stamp — changes when the app crosses midnight, so
 * "today"-derived data (Hebrew date, daily item, Shabbat info) refreshes
 * without a remount.
 */
export function useDayStamp(): string {
  const now = useNow();
  return dayKey(now);
}

export function useDayZmanim(date?: Date): DayZmanim {
  const location = useLocation();
  const now = useNow();

  const targetKey = date ? dayKey(date) : dayKey(now);
  const zmanim = useMemo(
    () => getZmanimForDate(location, date ?? new Date()),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- targetKey stands in for the date
    [location, targetKey]
  );

  const next = zmanim.find((z) => z.date.getTime() > now.getTime()) ?? null;
  const minutesToNext = next ? Math.max(0, Math.round((next.date.getTime() - now.getTime()) / 60000)) : null;
  return { zmanim, next, minutesToNext };
}

export function useHebrewToday(): HebrewDateInfo {
  const stamp = useDayStamp();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- stamp stands in for "today"
  return useMemo(() => getHebrewDate(new Date()), [stamp]);
}

export function useShabbatInfo(): ShabbatInfo {
  const location = useLocation();
  const stamp = useDayStamp();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- stamp stands in for "today"
  return useMemo(() => getShabbatInfo(location), [location, stamp]);
}
