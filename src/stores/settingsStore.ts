/**
 * Settings store — language, display mode, and reminder toggles.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ThemeMode = 'light' | 'dark';

export type ReminderId =
  | 'shacharit'
  | 'mincha'
  | 'arvit'
  | 'candles'
  | 'havdala'
  | 'parasha'
  | 'tehilim_daily'
  | 'daily_halacha'
  | 'shema_bedtime';

export interface ReminderConfig {
  enabled: boolean;
  /** Minutes before the halachic time (where relevant) */
  offsetMinutes: number;
}

export const DEFAULT_REMINDERS: Record<ReminderId, ReminderConfig> = {
  shacharit: { enabled: true, offsetMinutes: 30 },
  mincha: { enabled: true, offsetMinutes: 20 },
  arvit: { enabled: true, offsetMinutes: 0 }, // at tzeit itself, per the reminders UI copy
  candles: { enabled: true, offsetMinutes: 30 },
  havdala: { enabled: false, offsetMinutes: 0 },
  parasha: { enabled: true, offsetMinutes: 0 },
  tehilim_daily: { enabled: true, offsetMinutes: 0 },
  daily_halacha: { enabled: false, offsetMinutes: 0 },
  shema_bedtime: { enabled: false, offsetMinutes: 0 },
};

interface SettingsState {
  /** BCP-47 language code, 'he' is the product default */
  language: string;
  themeMode: ThemeMode;
  masterRemindersEnabled: boolean;
  reminders: Record<ReminderId, ReminderConfig>;

  setLanguage: (lang: string) => void;
  setThemeMode: (mode: ThemeMode) => void;
  setMasterReminders: (enabled: boolean) => void;
  toggleReminder: (id: ReminderId) => void;
  setReminderOffset: (id: ReminderId, offsetMinutes: number) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      language: 'he',
      themeMode: 'light',
      masterRemindersEnabled: true,
      reminders: DEFAULT_REMINDERS,

      setLanguage: (language) => set({ language }),
      setThemeMode: (themeMode) => set({ themeMode }),
      setMasterReminders: (masterRemindersEnabled) => set({ masterRemindersEnabled }),
      toggleReminder: (id) =>
        set((s) => ({
          reminders: { ...s.reminders, [id]: { ...s.reminders[id], enabled: !s.reminders[id].enabled } },
        })),
      setReminderOffset: (id, offsetMinutes) =>
        set((s) => ({
          reminders: { ...s.reminders, [id]: { ...s.reminders[id], offsetMinutes } },
        })),
    }),
    {
      name: 'veahavta-settings',
      storage: createJSONStorage(() => AsyncStorage),
      // Persisted snapshots may predate newly added ReminderIds — always
      // overlay them on the current defaults so every id exists.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<SettingsState>;
        return {
          ...current,
          ...p,
          reminders: { ...DEFAULT_REMINDERS, ...(p.reminders ?? {}) },
        };
      },
    }
  )
);
