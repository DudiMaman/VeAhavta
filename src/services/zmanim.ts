/**
 * Zmanim service — halachic times via kosher-zmanim (KosherJava port).
 * Pure functions: (location, date) → ordered list of zmanim for the day.
 */
import { ComplexZmanimCalendar, GeoLocation } from 'kosher-zmanim';
import { DateTime } from 'luxon';
import type { CityLocation } from '../stores/userStore';

export type ZmanKey =
  | 'alot'
  | 'misheyakir'
  | 'sunrise'
  | 'sofShma'
  | 'sofTfila'
  | 'chatzot'
  | 'minchaGedola'
  | 'minchaKetana'
  | 'plag'
  | 'sunset'
  | 'tzeit'
  | 'tzeitRT';

export interface Zman {
  key: ZmanKey;
  date: Date;
}

export interface DayZmanim {
  zmanim: Zman[];
  /** The first zman that is still ahead of `now`, or null when the day is done */
  next: Zman | null;
  /** Minutes from `now` until `next` */
  minutesToNext: number | null;
}

const ZMAN_ORDER: ZmanKey[] = [
  'alot',
  'misheyakir',
  'sunrise',
  'sofShma',
  'sofTfila',
  'chatzot',
  'minchaGedola',
  'minchaKetana',
  'plag',
  'sunset',
  'tzeit',
  'tzeitRT',
];

function toJsDate(d: unknown): Date | null {
  if (!d) return null;
  // kosher-zmanim returns Luxon DateTime instances
  const anyD = d as { toJSDate?: () => Date; toMillis?: () => number };
  if (typeof anyD.toJSDate === 'function') return anyD.toJSDate();
  if (d instanceof Date) return d;
  return null;
}

export function getZmanimForDate(location: CityLocation, date: Date): Zman[] {
  const geo = new GeoLocation(location.name, location.latitude, location.longitude, 0, location.timezone);
  const cal = new ComplexZmanimCalendar(geo);
  // A plain JS Date is interpreted in the DEVICE zone by kosher-zmanim, which
  // shifts the computed calendar day when the device and the selected city are
  // on different sides of midnight — anchor the civil date to the city's zone.
  cal.setDate(DateTime.fromJSDate(date, { zone: location.timezone }).startOf('day'));

  const raw: Record<ZmanKey, Date | null> = {
    alot: toJsDate(cal.getAlosHashachar()),
    misheyakir: toJsDate(cal.getMisheyakir10Point2Degrees()),
    sunrise: toJsDate(cal.getSunrise()),
    sofShma: toJsDate(cal.getSofZmanShmaGRA()),
    sofTfila: toJsDate(cal.getSofZmanTfilaGRA()),
    chatzot: toJsDate(cal.getChatzos()),
    // Explicit sunrise→sunset args (identical to the zero-arg default at sea
    // level; the lib's zero-arg overloads are missing from its typings)
    minchaGedola: toJsDate(cal.getMinchaGedola(cal.getSunrise(), cal.getSunset())),
    minchaKetana: toJsDate(cal.getMinchaKetana(cal.getSunrise(), cal.getSunset())),
    plag: toJsDate(cal.getPlagHamincha(cal.getSunrise(), cal.getSunset())),
    sunset: toJsDate(cal.getSunset()),
    tzeit: toJsDate(cal.getTzais()),
    tzeitRT: toJsDate(cal.getTzais72()),
  };

  return ZMAN_ORDER.filter((k) => raw[k] !== null).map((k) => ({ key: k, date: raw[k] as Date }));
}

export function getDayZmanim(location: CityLocation, date: Date, now: Date = new Date()): DayZmanim {
  const zmanim = getZmanimForDate(location, date);
  const next = zmanim.find((z) => z.date.getTime() > now.getTime()) ?? null;
  const minutesToNext = next ? Math.max(0, Math.round((next.date.getTime() - now.getTime()) / 60000)) : null;
  return { zmanim, next, minutesToNext };
}

/** Candle lighting for a given Friday/erev-chag (minutes before sunset per city custom) */
export function getCandleLighting(location: CityLocation, date: Date): Date | null {
  const geo = new GeoLocation(location.name, location.latitude, location.longitude, 0, location.timezone);
  const cal = new ComplexZmanimCalendar(geo);
  cal.setDate(DateTime.fromJSDate(date, { zone: location.timezone }).startOf('day'));
  cal.setCandleLightingOffset(location.candleOffset);
  return toJsDate(cal.getCandleLighting());
}

export function formatTime(d: Date, timezone: string): string {
  try {
    return new Intl.DateTimeFormat('he-IL', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: timezone,
    }).format(d);
  } catch {
    const h = `${d.getHours()}`.padStart(2, '0');
    const m = `${d.getMinutes()}`.padStart(2, '0');
    return `${h}:${m}`;
  }
}

/**
 * Which prayer window is "current" — used by the home screen chips
 * and by the notification scheduler.
 */
export type PrayerWindow = 'shacharit' | 'mincha' | 'arvit';

export function getCurrentPrayerWindow(location: CityLocation, now: Date = new Date()): PrayerWindow {
  const z = getZmanimForDate(location, now);
  const get = (k: ZmanKey) => z.find((x) => x.key === k)?.date?.getTime() ?? null;
  const minchaG = get('minchaGedola');
  const sunset = get('sunset');
  const t = now.getTime();
  if (minchaG !== null && sunset !== null) {
    if (t < minchaG) return 'shacharit';
    if (t < sunset) return 'mincha';
    return 'arvit';
  }
  const h = now.getHours();
  if (h < 12) return 'shacharit';
  if (h < 19) return 'mincha';
  return 'arvit';
}
