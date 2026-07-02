/**
 * i18n — i18next setup. Hebrew is the product default; ~20 more languages.
 *
 * Only the Hebrew bundle is materialized at startup — the other locale
 * modules load lazily (require on first use) when the user switches, keeping
 * ~300KB of translation objects off the cold-start path. Metro still bundles
 * every locale (static require paths), so switching works offline.
 *
 * Device-language detection drives the first-launch suggestion sheet
 * (see components/LanguageSuggestSheet).
 */
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';

import he from './locales/he';

export const DEFAULT_LANGUAGE = 'he';

export const RTL_LANGUAGES = ['he', 'ar', 'yi'];

export const SUPPORTED_LANGUAGES = [
  'he', 'en', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'uk', 'pl', 'nl',
  'hu', 'ro', 'tr', 'ar', 'yi', 'el', 'sv', 'zh', 'ja', 'ko',
] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

/** Native display names — static so the picker never loads 20 bundles */
const LANGUAGE_NATIVE_NAMES: Record<SupportedLanguage, string> = {
  he: 'עברית',
  en: 'English',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
  it: 'Italiano',
  pt: 'Português',
  ru: 'Русский',
  uk: 'Українська',
  pl: 'Polski',
  nl: 'Nederlands',
  hu: 'Magyar',
  ro: 'Română',
  tr: 'Türkçe',
  ar: 'العربية',
  yi: 'ייִדיש',
  el: 'Ελληνικά',
  sv: 'Svenska',
  zh: '中文（简体）',
  ja: '日本語',
  ko: '한국어',
};

/** Lazy loaders — literal paths so Metro statically bundles each module */
const LOCALE_LOADERS: Record<SupportedLanguage, () => { default: object }> = {
  he: () => ({ default: he }),
  en: () => require('./locales/en'),
  es: () => require('./locales/es'),
  fr: () => require('./locales/fr'),
  de: () => require('./locales/de'),
  it: () => require('./locales/it'),
  pt: () => require('./locales/pt'),
  ru: () => require('./locales/ru'),
  uk: () => require('./locales/uk'),
  pl: () => require('./locales/pl'),
  nl: () => require('./locales/nl'),
  hu: () => require('./locales/hu'),
  ro: () => require('./locales/ro'),
  tr: () => require('./locales/tr'),
  ar: () => require('./locales/ar'),
  yi: () => require('./locales/yi'),
  el: () => require('./locales/el'),
  sv: () => require('./locales/sv'),
  zh: () => require('./locales/zh'),
  ja: () => require('./locales/ja'),
  ko: () => require('./locales/ko'),
};

function isSupported(code: string): code is SupportedLanguage {
  return (SUPPORTED_LANGUAGES as readonly string[]).includes(code);
}

/** Materialize + register a locale bundle (no-op when already loaded) */
export function ensureLanguageLoaded(language: string): void {
  if (!isSupported(language) || i18n.hasResourceBundle(language, 'translation')) return;
  const bundle = LOCALE_LOADERS[language]().default;
  i18n.addResourceBundle(language, 'translation', bundle);
}

/** Device language if we support it, else null */
export function getSupportedDeviceLanguage(): SupportedLanguage | null {
  const locales = getLocales();
  for (const l of locales) {
    const code = (l.languageCode ?? '').toLowerCase();
    if (isSupported(code)) return code;
  }
  return null;
}

export function isRTL(language: string): boolean {
  return RTL_LANGUAGES.includes(language);
}

/** Native display name of a language (for the picker + suggestion sheet) */
export function languageDisplayName(code: string): string {
  return isSupported(code) ? LANGUAGE_NATIVE_NAMES[code] : code;
}

i18n.use(initReactI18next).init({
  resources: { he: { translation: he } },
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
