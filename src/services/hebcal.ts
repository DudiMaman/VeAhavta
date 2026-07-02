/**
 * Hebrew calendar service — Hebrew date, parashat hashavua, Shabbat times,
 * holidays and fasts. Powered by @hebcal/core.
 */
import { HDate, HebrewCalendar, Location as HebcalLocation, ParshaEvent, Sedra } from '@hebcal/core';
import type { CityLocation } from '../stores/userStore';

export interface HebrewDateInfo {
  /** e.g. י״ז תמוז תשפ״ו */
  hebrew: string;
  /** e.g. Tamuz 17, 5786 (for LTR locales) */
  transliterated: string;
  hdate: HDate;
}

export interface ShabbatInfo {
  /** Hebrew parsha name e.g. פרשת פינחס */
  parshaHe: string;
  parshaEn: string;
  /** Friday date of the upcoming Shabbat */
  friday: Date;
  saturday: Date;
  candleLighting: Date | null;
  /** Halachic Shabbat start (candle lighting is minhag-offset before sunset) */
  havdalah: Date | null;
  fridayHebrewDate: string;
}

export interface HolidayItem {
  date: Date;
  hebrewDate: string;
  titleHe: string;
  titleEn: string;
  categories: string[];
  isFast: boolean;
  /** Days from today (0 = today) */
  daysAway: number;
}

function hebcalLocation(loc: CityLocation): HebcalLocation {
  const inIsrael = loc.timezone === 'Asia/Jerusalem';
  return new HebcalLocation(loc.latitude, loc.longitude, inIsrael, loc.timezone, loc.name, inIsrael ? 'IL' : undefined);
}

export function isInIsrael(loc: CityLocation | null): boolean {
  return (loc?.timezone ?? 'Asia/Jerusalem') === 'Asia/Jerusalem';
}

export function getHebrewDate(date: Date = new Date()): HebrewDateInfo {
  const hdate = new HDate(date);
  return {
    hebrew: hdate.renderGematriya(true),
    transliterated: hdate.render('en'),
    hdate,
  };
}

/** Upcoming (or current) Shabbat details for the given location */
export function getShabbatInfo(loc: CityLocation, from: Date = new Date()): ShabbatInfo {
  const day = from.getDay(); // 0=Sun ... 5=Fri, 6=Sat
  const daysToSaturday = (6 - day + 7) % 7;
  const saturday = new Date(from);
  saturday.setDate(from.getDate() + daysToSaturday);
  saturday.setHours(12, 0, 0, 0);
  const friday = new Date(saturday);
  friday.setDate(saturday.getDate() - 1);

  const hd = new HDate(saturday);
  const il = isInIsrael(loc);
  const sedra = new Sedra(hd.getFullYear(), il);
  const parshaEvent = new ParshaEvent(sedra.lookup(hd));
  const parshaHe = parshaEvent.render('he-x-NoNikud');
  const parshaEn = parshaEvent.render('en');

  const events = HebrewCalendar.calendar({
    start: friday,
    end: saturday,
    location: hebcalLocation(loc),
    candlelighting: true,
    havdalahDeg: 8.5, // tzeit-based havdalah (havdalahMins: 0 would SUPPRESS the event)
    il,
  });

  let candleLighting: Date | null = null;
  let havdalah: Date | null = null;
  for (const ev of events) {
    const cats = ev.getCategories();
    const evAny = ev as unknown as { eventTime?: Date };
    if (cats.includes('candles') && evAny.eventTime) candleLighting = evAny.eventTime;
    if (cats.includes('havdalah') && evAny.eventTime) havdalah = evAny.eventTime;
  }

  return {
    parshaHe,
    parshaEn,
    friday,
    saturday,
    candleLighting,
    havdalah,
    fridayHebrewDate: new HDate(friday).renderGematriya(true),
  };
}

/** Upcoming holidays & fasts within `days` days */
export function getUpcomingHolidays(loc: CityLocation, days = 90, from: Date = new Date()): HolidayItem[] {
  const il = isInIsrael(loc);
  const end = new Date(from.getTime() + days * 24 * 60 * 60 * 1000);
  const events = HebrewCalendar.calendar({
    start: from,
    end,
    il,
    noModern: true,
    noRoshChodesh: false,
    sedrot: false,
  });

  const startOfToday = new Date(from);
  startOfToday.setHours(0, 0, 0, 0);

  return events
    .filter((ev) => {
      const cats = ev.getCategories();
      return cats.includes('holiday') || cats.includes('roshchodesh') || cats.includes('fast');
    })
    .map((ev) => {
      const date = ev.getDate().greg();
      const cats = ev.getCategories();
      return {
        date,
        hebrewDate: ev.getDate().renderGematriya(true),
        titleHe: ev.render('he-x-NoNikud'),
        titleEn: ev.render('en'),
        categories: cats,
        isFast: cats.includes('fast'),
        daysAway: Math.round((date.getTime() - startOfToday.getTime()) / (24 * 60 * 60 * 1000)),
      };
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime());
}

/** Today's daily Tehillim portion by the monthly cycle (Yom BaChodesh) */
export function getDailyTehillimPortion(date: Date = new Date()): { day: number; chapters: [number, number] } {
  const MONTHLY_SPLIT: [number, number][] = [
    [1, 9], [10, 17], [18, 22], [23, 28], [29, 34], [35, 38], [39, 43], [44, 48],
    [49, 54], [55, 59], [60, 65], [66, 68], [69, 71], [72, 76], [77, 78], [79, 82],
    [83, 87], [88, 89], [90, 96], [97, 103], [104, 105], [106, 107], [108, 112],
    [113, 118], [119, 119], [119, 119], [120, 134], [135, 139], [140, 144], [145, 150],
  ];
  const hd = new HDate(date);
  const dayOfMonth = Math.min(hd.getDate(), 30);
  return { day: dayOfMonth, chapters: MONTHLY_SPLIT[dayOfMonth - 1] };
}

/** BCP-47 tag for Intl from an app language code — the single mapping point */
export function localeTag(language: string): string {
  return language === 'he' ? 'he-IL' : language;
}

export function formatGregorianDate(date: Date, language: string): string {
  try {
    return new Intl.DateTimeFormat(localeTag(language), {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(date);
  } catch {
    return date.toDateString();
  }
}
