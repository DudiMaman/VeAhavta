/**
 * Subscription store — free / trial / monthly / yearly.
 * Purchases go through services/subscription.ts (mock provider today,
 * RevenueCat/StoreKit adapter later — same interface).
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type SubscriptionPlan = 'monthly' | 'yearly';
export type SubscriptionStatus = 'free' | 'trial' | 'monthly' | 'yearly';

export const TRIAL_DAYS = 3;

export const PLAN_PRICING = {
  yearly: { price: 149.9, currency: '₪', perMonth: 12.5, savingsPercent: 37 },
  monthly: { price: 19.9, currency: '₪' },
} as const;

interface SubscriptionState {
  status: SubscriptionStatus;
  /** Plan that the trial converts into when it ends */
  trialPlan: SubscriptionPlan | null;
  trialEndsAt: string | null;
  purchasedAt: string | null;

  /** True for trial/monthly/yearly (trial still valid) */
  isPremium: () => boolean;
  startTrial: (plan: SubscriptionPlan) => void;
  activate: (plan: SubscriptionPlan) => void;
  cancel: () => void;
  /** Re-evaluate trial expiry; called on app start */
  refresh: () => void;
}

export const useSubscriptionStore = create<SubscriptionState>()(
  persist(
    (set, get) => ({
      status: 'free',
      trialPlan: null,
      trialEndsAt: null,
      purchasedAt: null,

      isPremium: () => {
        const s = get();
        if (s.status === 'monthly' || s.status === 'yearly') return true;
        if (s.status === 'trial' && s.trialEndsAt) {
          return new Date(s.trialEndsAt).getTime() > Date.now();
        }
        return false;
      },

      startTrial: (plan) => {
        const ends = new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000);
        set({ status: 'trial', trialPlan: plan, trialEndsAt: ends.toISOString(), purchasedAt: new Date().toISOString() });
      },

      activate: (plan) =>
        set({ status: plan, trialPlan: null, trialEndsAt: null, purchasedAt: new Date().toISOString() }),

      cancel: () => set({ status: 'free', trialPlan: null, trialEndsAt: null }),

      refresh: () => {
        const s = get();
        if (s.status === 'trial' && s.trialEndsAt && new Date(s.trialEndsAt).getTime() <= Date.now()) {
          // Trial ended — in production the store/receipt decides; mock converts to the chosen plan.
          if (s.trialPlan) set({ status: s.trialPlan });
          else set({ status: 'free', trialEndsAt: null });
        }
      },
    }),
    { name: 'veahavta-subscription', storage: createJSONStorage(() => AsyncStorage) }
  )
);
