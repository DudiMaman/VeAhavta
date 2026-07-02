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
  const status = useSubscriptionStore((s) => s.status);
  const trialEndsAt = useSubscriptionStore((s) => s.trialEndsAt);

  const isPremium =
    status === 'monthly' ||
    status === 'yearly' ||
    (status === 'trial' && !!trialEndsAt && new Date(trialEndsAt).getTime() > Date.now());

  const gate = useCallback(
    (action: () => void) => () => {
      if (isPremium) action();
      else navigation.navigate('Paywall');
    },
    [isPremium, navigation]
  );

  /** Imperative variant: returns true if allowed, opens paywall otherwise */
  const requirePremium = useCallback(() => {
    if (isPremium) return true;
    navigation.navigate('Paywall');
    return false;
  }, [isPremium, navigation]);

  return { isPremium, gate, requirePremium };
}
