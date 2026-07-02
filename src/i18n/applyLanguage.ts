/**
 * applyLanguage — switch app language: update i18next + settings store,
 * and if text direction changed (RTL⇄LTR), force the new direction and reload.
 *
 * I18nManager.isRTL is frozen per launch — forceRTL only affects the NEXT
 * launch, so a direction change requires exactly one reload. The once-guard
 * prevents reload loops on platforms where the flip doesn't stick (dev).
 */
import { I18nManager } from 'react-native';
import * as Updates from 'expo-updates';
import i18n, { ensureLanguageLoaded, isRTL } from './index';
import { useSettingsStore } from '../stores/settingsStore';

let reloadedThisLaunch = false;

async function forceDirection(wantRTL: boolean): Promise<void> {
  I18nManager.allowRTL(wantRTL);
  I18nManager.forceRTL(wantRTL);
  if (reloadedThisLaunch) return;
  reloadedThisLaunch = true;
  try {
    await Updates.reloadAsync();
  } catch {
    // Dev / Expo Go without updates — direction fully applies on next launch.
  }
}

export async function applyLanguage(language: string): Promise<void> {
  useSettingsStore.getState().setLanguage(language);
  ensureLanguageLoaded(language);
  await i18n.changeLanguage(language);

  const wantRTL = isRTL(language);
  if (I18nManager.isRTL !== wantRTL) {
    await forceDirection(wantRTL);
  }
}

/**
 * Ensure the runtime direction matches the persisted language.
 * Call once per launch, AFTER the settings store has hydrated.
 */
export function syncDirectionWithLanguage(): void {
  const language = useSettingsStore.getState().language;
  const wantRTL = isRTL(language);
  if (I18nManager.isRTL !== wantRTL) {
    void forceDirection(wantRTL);
  }
}
