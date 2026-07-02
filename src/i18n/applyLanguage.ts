/**
 * applyLanguage — switch app language: update i18next + settings store,
 * and if text direction changed (RTL⇄LTR), force the new direction and reload.
 */
import { I18nManager } from 'react-native';
import * as Updates from 'expo-updates';
import i18n, { isRTL } from './index';
import { useSettingsStore } from '../stores/settingsStore';

export async function applyLanguage(language: string): Promise<void> {
  useSettingsStore.getState().setLanguage(language);
  await i18n.changeLanguage(language);

  const wantRTL = isRTL(language);
  if (I18nManager.isRTL !== wantRTL) {
    I18nManager.allowRTL(wantRTL);
    I18nManager.forceRTL(wantRTL);
    try {
      await Updates.reloadAsync();
    } catch {
      // Dev / Expo Go without updates — direction fully applies on next launch.
    }
  }
}

/** Ensure the runtime direction matches the persisted language; call on startup. */
export function syncDirectionWithLanguage(): void {
  const language = useSettingsStore.getState().language;
  const wantRTL = isRTL(language);
  if (I18nManager.isRTL !== wantRTL) {
    I18nManager.allowRTL(wantRTL);
    I18nManager.forceRTL(wantRTL);
  }
}
