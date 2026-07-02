/**
 * User store — onboarding profile, auth (local mock until a backend is wired),
 * and location. Persisted to AsyncStorage.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Gender = 'male' | 'female' | null;
export type AgeGroup = '18-24' | '25-34' | '35-44' | '45-54' | '55+' | null;
export type Goal = 'tefila' | 'zmanim' | 'shabbat' | 'learning' | 'tehilim' | 'habits';
export type ConnectionLevel = 'observant' | 'traditional' | 'connecting' | 'curious' | null;
export type Nusach = 'ashkenaz' | 'sefard' | 'edot_hamizrach';

export interface CityLocation {
  /** i18n key under cities.* — display resolves per language */
  key: string;
  /** Canonical Hebrew name (kept for notifications payloads etc.) */
  name: string;
  latitude: number;
  longitude: number;
  timezone: string;
  /** Candle-lighting minutes before sunset (Jerusalem 40, elsewhere 18) */
  candleOffset: number;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

interface UserState {
  // Onboarding questionnaire
  gender: Gender;
  ageGroup: AgeGroup;
  goals: Goal[];
  connectionLevel: ConnectionLevel;
  nusach: Nusach;
  location: CityLocation | null;
  onboardingCompleted: boolean;
  hasSeenLanguageSuggestion: boolean;

  // Auth (local until backend integration)
  user: AuthUser | null;

  setGender: (g: Gender) => void;
  setAgeGroup: (a: AgeGroup) => void;
  toggleGoal: (g: Goal) => void;
  setConnectionLevel: (c: ConnectionLevel) => void;
  setNusach: (n: Nusach) => void;
  setLocation: (l: CityLocation) => void;
  completeOnboarding: () => void;
  markLanguageSuggestionSeen: () => void;
  signUp: (name: string, email: string) => void;
  signIn: (email: string) => void;
  signOut: () => void;
  resetProfile: () => void;
}

export const JERUSALEM: CityLocation = {
  key: 'jerusalem',
  name: 'ירושלים',
  latitude: 31.7683,
  longitude: 35.2137,
  timezone: 'Asia/Jerusalem',
  candleOffset: 40,
};

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      gender: null,
      ageGroup: null,
      goals: [],
      connectionLevel: null,
      nusach: 'sefard',
      location: null,
      onboardingCompleted: false,
      hasSeenLanguageSuggestion: false,
      user: null,

      setGender: (gender) => set({ gender }),
      setAgeGroup: (ageGroup) => set({ ageGroup }),
      toggleGoal: (goal) =>
        set((s) => ({
          goals: s.goals.includes(goal) ? s.goals.filter((g) => g !== goal) : [...s.goals, goal],
        })),
      setConnectionLevel: (connectionLevel) => set({ connectionLevel }),
      setNusach: (nusach) => set({ nusach }),
      setLocation: (location) => set({ location }),
      completeOnboarding: () => set({ onboardingCompleted: true }),
      markLanguageSuggestionSeen: () => set({ hasSeenLanguageSuggestion: true }),

      signUp: (name, email) =>
        set({
          user: {
            id: `local-${Math.random().toString(36).slice(2, 10)}`,
            name,
            email,
            createdAt: new Date().toISOString(),
          },
        }),
      signIn: (email) =>
        set({
          user: get().user?.email === email
            ? get().user
            : {
                id: `local-${Math.random().toString(36).slice(2, 10)}`,
                name: email.split('@')[0],
                email,
                createdAt: new Date().toISOString(),
              },
        }),
      signOut: () => set({ user: null }),
      resetProfile: () =>
        set({
          gender: null,
          ageGroup: null,
          goals: [],
          connectionLevel: null,
          location: null,
          onboardingCompleted: false,
        }),
    }),
    { name: 'veahavta-user', storage: createJSONStorage(() => AsyncStorage) }
  )
);
