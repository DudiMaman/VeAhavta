/**
 * וְאָהַבְתָ — Jewish daily companion (subscription app).
 * Entry: fonts → i18n/direction sync → navigation. The language-suggestion
 * sheet mounts globally and appears once on first launch when the device
 * language differs from the Hebrew default.
 */
import React, { useEffect } from 'react';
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
import i18n from './src/i18n';
import { syncDirectionWithLanguage } from './src/i18n/applyLanguage';
import { AppNavigator } from './src/navigation';
import { LanguageSuggestSheet } from './src/components/LanguageSuggestSheet';
import { useSettingsStore } from './src/stores/settingsStore';
import { useSubscriptionStore } from './src/stores/subscriptionStore';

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

  useEffect(() => {
    // Persisted language may differ from the default the bundle booted with.
    if (i18n.language !== language) i18n.changeLanguage(language);
    syncDirectionWithLanguage();
    // Re-evaluate trial expiry on every launch.
    useSubscriptionStore.getState().refresh();
  }, [language]);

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
