/**
 * Navigation types — the single source of truth for route names and params.
 */
import type { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabsParamList = {
  Home: undefined;
  Zmanim: undefined;
  Shabbat: undefined;
  DailyContent: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  Quiz: undefined;
  Location: undefined;
  SignUp: undefined;
  SignIn: undefined;
  /** Dark plans paywall (2j) — modal, opens from anywhere via usePremiumGate */
  Paywall: undefined;
  /** Light compare paywall (2k) */
  PaywallCompare: undefined;
  Main: NavigatorScreenParams<MainTabsParamList> | undefined;
  Reminders: undefined;
  Prayers: undefined;
  PrayerReader: { prayerId: string };
  Tehillim: undefined;
  TehillimReader: { chapter: number };
  Mitzvot: undefined;
  MitzvaDetail: { categoryId: string; itemId: string };
  Profile: undefined;
  LanguageSettings: undefined;
};
