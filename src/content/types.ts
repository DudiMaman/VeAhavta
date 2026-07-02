/**
 * Content types — the contract between the static content modules
 * (prayers, tehillim, mitzvot, daily items) and the reader screens.
 * Prepared for a dynamic CMS later: the same shapes can be served remotely.
 */

/** A single section of a prayer (e.g. אשרי, עמידה, עלינו) */
export interface PrayerSection {
  id: string;
  /** Hebrew section title, e.g. "אַשְׁרֵי" */
  title: string;
  /** Full Hebrew liturgical text WITH nikud (biblical script) */
  text: string;
  /** Optional instruction line (e.g. "אומרים בעמידה, רגליים צמודות") */
  instruction?: string;
  /** Limit to a nusach; absent = all nusachim */
  nusach?: ('ashkenaz' | 'sefard' | 'edot_hamizrach')[];
}

export interface Prayer {
  id: string;
  /** i18n key under prayers.* for the localized title */
  titleKey: string;
  /** Hebrew display title */
  titleHe: string;
  /** Short subtitle/description in Hebrew */
  subtitleHe: string;
  /** Icon hint for the list screen */
  icon: 'sun' | 'sunset' | 'moon' | 'shema' | 'bread' | 'road' | 'morning' | 'sleep';
  /** Recommended prayer window (for "מומלץ עכשיו") */
  window?: 'shacharit' | 'mincha' | 'arvit' | null;
  sections: PrayerSection[];
  /** Free users may read a teaser; full text is premium */
  premium: boolean;
}

/** One Tehillim chapter */
export interface TehillimChapter {
  chapter: number;
  /** Hebrew chapter label in gematria, e.g. קי״ט */
  hebrewName: string;
  /** Verses WITH nikud */
  verses: string[];
}

export interface MitzvaItem {
  id: string;
  /** Hebrew title */
  title: string;
  /** Full Hebrew body — the custom/halacha explained (a few paragraphs) */
  body: string;
  /** Source reference, e.g. "שולחן ערוך או״ח סימן רס״ג" */
  source?: string;
}

export interface MitzvaCategory {
  id: string;
  /** i18n key under mitzvot.* */
  titleKey: string;
  titleHe: string;
  icon: 'candle' | 'book' | 'calendar' | 'kashrut' | 'tefila' | 'home';
  items: MitzvaItem[];
}

/** Daily rotating content item (halacha yomit / chizuk) */
export interface DailyItem {
  id: string;
  /** Tag shown on the parchment card, e.g. "הלכה יומית" */
  tag: string;
  title: string;
  body: string;
  source?: string;
}
