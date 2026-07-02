/**
 * usePremiumGate — the paywall gating rule of the product:
 * the paywall can be dismissed (X), but every premium action afterwards
 * re-opens it until the user subscribes.
 *
 * Usage:
 *   const { isPremium, gate } = usePremiumGate();
 *   <Pressable onPress={gate(() => navigation.navigate('PrayerReader', {...}))} />
 */
import { useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSubscriptionStore } from '../stores/subscriptionStore';
import type { RootStackParamList } from '../navigation/types';

export function usePremiumGate() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  // Single source of truth: the store's isPremium() (handles trial expiry,
  // and later receipt/grace logic when a real provider replaces the mock).
  const isPremium = useSubscriptionStore((s) => s.isPremium());

  /** The one paywall entry point — lock CTAs and gates all route through here */
  const openPaywall = useCallback(() => {
    navigation.navigate('Paywall');
  }, [navigation]);

  const gate = useCallback(
    (action: () => void) => () => {
      if (isPremium) action();
      else openPaywall();
    },
    [isPremium, openPaywall]
  );

  /** Imperative variant: returns true if allowed, opens paywall otherwise */
  const requirePremium = useCallback(() => {
    if (isPremium) return true;
    openPaywall();
    return false;
  }, [isPremium, openPaywall]);

  return { isPremium, gate, requirePremium, openPaywall };
}
