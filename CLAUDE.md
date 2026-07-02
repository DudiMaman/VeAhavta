# וְאָהַבְתָ (VeAhavta) — Jewish Daily Companion

React Native (Expo SDK 57, TypeScript strict) subscription app. Default language Hebrew (full RTL), ~21 locales.
Expo docs for this SDK: https://docs.expo.dev/versions/v57.0.0/

## Design — source of truth
העיצובים והמפרט המלא נמצאים ב־`design/README.md` + `design/Veahavta Screens v2.dc.html` — יש לממש פיקסל־פרפקט לפי המפרט. כל ערכי הצבע/צל/טיפוגרפיה נמצאים כ־inline styles בקובץ ה־HTML. פיצול לפי מסך: `design/screens/2a.html`–`2r.html` (+`_keyframes.html` לאנימציות).

- **Never invent colors/shadows/fonts** — import from `src/constants/theme.ts` only.
- Icons: thin-stroke SVG via `src/components/icons` (react-native-svg). No emoji, no raster icons.
- Fonts: David Libre (brand/onboarding titles), Frank Ruhl Libre (core titles), Heebo (UI/body) — already loaded in `App.tsx`.
- RTL: layouts are built RTL-first (`I18nManager.forceRTL` synced to language in `src/i18n/applyLanguage.ts`).

## Structure
- `src/constants/theme.ts` — colors, gradients, shadows, fonts, radii, spacing tokens
- `src/components/` — reusable UI (Screen, Card, PrimaryButton, Toggle, SelectableCard, ProgressDots, Shimmer, GoldGradientText, BrandRow, ScreenHeader, LanguageSuggestSheet, icons/)
- `src/screens/` — onboarding/, quiz/, paywall/, auth/, main/, content/, profile/
- `src/navigation/` — route types (`types.ts`), custom TabBar, root navigator
- `src/stores/` — zustand + AsyncStorage: userStore, subscriptionStore, settingsStore
- `src/services/` — zmanim (kosher-zmanim), hebcal (@hebcal/core), notifications (expo-notifications), subscription (mock provider interface), location
- `src/hooks/` — usePremiumGate (paywall gating), useZmanim
- `src/i18n/` — i18next; `locales/he.ts` is the source-of-truth locale (all other locales mirror its keys exactly)
- `src/content/` — static Jewish content (prayers with nikud, tehillim JSON, mitzvot, daily items); shapes in `src/content/types.ts`

## Product rules
- Paywall (2j) is dismissible with X, but **every premium action re-opens it** until subscribed — use `usePremiumGate().gate(...)` around premium actions.
- Free tier: zmanim only. Premium: reminders, daily content, Shabbat/holidays, tehillim, prayers.
- Subscription: mock provider behind `SubscriptionProvider` interface (`src/services/subscription.ts`) — swap for RevenueCat later without UI changes.

## Commands
- `npm run typecheck` — tsc --noEmit (must stay clean)
- `npx expo start` — dev server
