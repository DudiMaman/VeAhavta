/**
 * וְאָהַבְתָ — Jewish daily companion (subscription app).
 * Entry: fonts → i18n/direction sync → navigation. The language-suggestion
 * sheet mounts globally and appears once on first launch when the device
 * language differs from the Hebrew default.
 */
import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreenNative from 'expo-splash-screen';
import {
  useFonts,
  DavidLibre_400Regular,
  DavidLibre_500Medium,
  DavidLibre_700Bold,
} from '@expo-google-fonts/david-libre';
import {
  FrankRuhlLibre_400Regular,
  FrankRuhlLibre_500Medium,
  FrankRuhlLibre_700Bold,
  FrankRuhlLibre_900Black,
} from '@expo-google-fonts/frank-ruhl-libre';
import {
  Heebo_300Light,
  Heebo_400Regular,
  Heebo_500Medium,
  Heebo_600SemiBold,
  Heebo_700Bold,
  Heebo_800ExtraBold,
} from '@expo-google-fonts/heebo';

import './src/i18n';
import i18n, { ensureLanguageLoaded } from './src/i18n';
import { syncDirectionWithLanguage } from './src/i18n/applyLanguage';
import { AppNavigator } from './src/navigation';
import { LanguageSuggestSheet } from './src/components/LanguageSuggestSheet';
import { useSettingsStore } from './src/stores/settingsStore';
import { useSubscriptionStore } from './src/stores/subscriptionStore';
import { JERUSALEM, useUserStore } from './src/stores/userStore';
import { refreshScheduledNotifications } from './src/services/notifications';

/** True once a zustand-persist store has finished rehydrating from AsyncStorage */
function useStoreHydrated(store: { persist: { hasHydrated: () => boolean; onFinishHydration: (fn: () => void) => () => void } }) {
  const [hydrated, setHydrated] = useState(store.persist.hasHydrated());
  useEffect(() => store.persist.onFinishHydration(() => setHydrated(true)), [store]);
  return hydrated;
}

SplashScreenNative.preventAutoHideAsync().catch(() => {});

export default function App() {
  const language = useSettingsStore((s) => s.language);

  const [fontsLoaded] = useFonts({
    DavidLibre_400Regular,
    DavidLibre_500Medium,
    DavidLibre_700Bold,
    FrankRuhlLibre_400Regular,
    FrankRuhlLibre_500Medium,
    FrankRuhlLibre_700Bold,
    FrankRuhlLibre_900Black,
    Heebo_300Light,
    Heebo_400Regular,
    Heebo_500Medium,
    Heebo_600SemiBold,
    Heebo_700Bold,
    Heebo_800ExtraBold,
  });

  const settingsHydrated = useStoreHydrated(useSettingsStore);
  const userHydrated = useStoreHydrated(useUserStore);
  const subscriptionHydrated = useStoreHydrated(useSubscriptionStore);
  const storesHydrated = settingsHydrated && userHydrated && subscriptionHydrated;

  useEffect(() => {
    // Direction/language decisions must wait for the persisted state —
    // acting on pre-hydration defaults would flip RTL for LTR users.
    if (!storesHydrated) return;
    if (i18n.language !== language) {
      ensureLanguageLoaded(language);
      i18n.changeLanguage(language);
    }
    syncDirectionWithLanguage();
    // Re-evaluate trial expiry on every launch.
    useSubscriptionStore.getState().refresh();

    // The reminder schedule only covers ~3 days ahead — silently re-extend it
    // each launch (no-op unless premium + permission already granted).
    const subscription = useSubscriptionStore.getState();
    const settings = useSettingsStore.getState();
    if (subscription.isPremium()) {
      void refreshScheduledNotifications(
        useUserStore.getState().location ?? JERUSALEM,
        settings.reminders,
        settings.masterRemindersEnabled
      );
    }
  }, [storesHydrated, language]);

  useEffect(() => {
    if (fontsLoaded) SplashScreenNative.hideAsync().catch(() => {});
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AppNavigator />
      <LanguageSuggestSheet />
    </SafeAreaProvider>
  );
}
