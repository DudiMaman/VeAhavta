/**
 * Tehillim — the complete Book of Psalms (150 chapters, Hebrew WITH nikud).
 * Data source: Sefaria "Tanach with Nikkud" version (nikud, no cantillation),
 * pre-fetched into tehillim.json at build time.
 */

import type { TehillimChapter } from './types';

/**
 * The ~320KB JSON is materialized lazily on first read, keeping the psalms
 * text off the cold-start critical path (Metro still bundles it).
 */
let cache: TehillimChapter[] | null = null;

/** All 150 chapters, ordered 1..150. */
export function getAllTehillim(): TehillimChapter[] {
  if (!cache) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    cache = require('./tehillim.json') as TehillimChapter[];
  }
  return cache;
}

export const TEHILLIM_CHAPTER_COUNT = 150;

/** Returns chapter n (1–150), or undefined when out of range. */
export function getTehillimChapter(n: number): TehillimChapter | undefined {
  const all = getAllTehillim();
  if (!Number.isInteger(n) || n < 1 || n > all.length) {
    return undefined;
  }
  return all[n - 1];
}

const GERESH = '׳'; // ׳
const GERSHAYIM = '״'; // ״

const HUNDREDS = ['', 'ק', 'ר', 'ש', 'ת', 'תק', 'תר', 'תש', 'תת', 'תתק'];
const TENS = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'];
const UNITS = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];

/**
 * Hebrew numeral (gematria) label for a chapter number, with geresh for a
 * single letter (א׳) and gershayim before the last letter otherwise (קי״ט).
 * Valid for 1–999; matches the `hebrewName` values stored in tehillim.json.
 */
export function hebrewChapterName(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > 999) {
    return String(n);
  }

  let letters =
    HUNDREDS[Math.floor(n / 100)] +
    TENS[Math.floor((n % 100) / 10)] +
    UNITS[n % 10];

  // 15/16 (and 115/116, ...) are written ט״ו/ט״ז to avoid the Divine Name.
  letters = letters.replace('יה', 'טו').replace('יו', 'טז');

  if (letters.length === 1) {
    return letters + GERESH;
  }
  return letters.slice(0, -1) + GERSHAYIM + letters.slice(-1);
}
