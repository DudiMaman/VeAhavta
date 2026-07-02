/**
 * i18n — i18next setup. Hebrew is the product default; ~20 more languages.
 * Device-language detection drives the first-launch suggestion sheet
 * (see components/LanguageSuggestSheet).
 */
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';

import he from './locales/he';
import en from './locales/en';
import es from './locales/es';
import fr from './locales/fr';
import de from './locales/de';
import it from './locales/it';
import pt from './locales/pt';
import ru from './locales/ru';
import uk from './locales/uk';
import pl from './locales/pl';
import nl from './locales/nl';
import hu from './locales/hu';
import ro from './locales/ro';
import tr from './locales/tr';
import ar from './locales/ar';
import yi from './locales/yi';
import el from './locales/el';
import sv from './locales/sv';
import zh from './locales/zh';
import ja from './locales/ja';
import ko from './locales/ko';

export const DEFAULT_LANGUAGE = 'he';

export const RTL_LANGUAGES = ['he', 'ar', 'yi'];

export const SUPPORTED_LANGUAGES = [
  'he', 'en', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'uk', 'pl', 'nl',
  'hu', 'ro', 'tr', 'ar', 'yi', 'el', 'sv', 'zh', 'ja', 'ko',
] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

const resources = {
  he: { translation: he },
  en: { translation: en },
  es: { translation: es },
  fr: { translation: fr },
  de: { translation: de },
  it: { translation: it },
  pt: { translation: pt },
  ru: { translation: ru },
  uk: { translation: uk },
  pl: { translation: pl },
  nl: { translation: nl },
  hu: { translation: hu },
  ro: { translation: ro },
  tr: { translation: tr },
  ar: { translation: ar },
  yi: { translation: yi },
  el: { translation: el },
  sv: { translation: sv },
  zh: { translation: zh },
  ja: { translation: ja },
  ko: { translation: ko },
};

/** Device language if we support it, else null */
export function getSupportedDeviceLanguage(): SupportedLanguage | null {
  const locales = getLocales();
  for (const l of locales) {
    const code = (l.languageCode ?? '').toLowerCase();
    if ((SUPPORTED_LANGUAGES as readonly string[]).includes(code)) return code as SupportedLanguage;
  }
  return null;
}

export function isRTL(language: string): boolean {
  return RTL_LANGUAGES.includes(language);
}

/** Native display name of a language (for the picker + suggestion sheet) */
export function languageDisplayName(code: string): string {
  const res = (resources as Record<string, { translation: { languageName?: string } }>)[code];
  return res?.translation?.languageName ?? code;
}

i18n.use(initReactI18next).init({
  resources,
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
