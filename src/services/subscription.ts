/**
 * Subscription service — provider-agnostic purchase interface.
 *
 * Today: MockSubscriptionProvider (instant success, drives the zustand store).
 * Later: swap in a RevenueCat / expo-in-app-purchases adapter implementing
 * the same SubscriptionProvider interface — no UI changes required.
 */
import { useSubscriptionStore, type SubscriptionPlan } from '../stores/subscriptionStore';

export interface PurchaseResult {
  success: boolean;
  error?: string;
}

export interface SubscriptionProvider {
  /** Start the 3-day free trial that converts into `plan` */
  purchaseWithTrial(plan: SubscriptionPlan): Promise<PurchaseResult>;
  /** Direct purchase without trial (compare paywall CTA) */
  purchase(plan: SubscriptionPlan): Promise<PurchaseResult>;
  restorePurchases(): Promise<PurchaseResult>;
  cancelSubscription(): Promise<PurchaseResult>;
}

class MockSubscriptionProvider implements SubscriptionProvider {
  private simulateLatency(ms = 900): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async purchaseWithTrial(plan: SubscriptionPlan): Promise<PurchaseResult> {
    await this.simulateLatency();
    useSubscriptionStore.getState().startTrial(plan);
    return { success: true };
  }

  async purchase(plan: SubscriptionPlan): Promise<PurchaseResult> {
    await this.simulateLatency();
    useSubscriptionStore.getState().activate(plan);
    return { success: true };
  }

  async restorePurchases(): Promise<PurchaseResult> {
    await this.simulateLatency(600);
    // Mock: nothing to restore unless already persisted locally.
    const premium = useSubscriptionStore.getState().isPremium();
    return premium ? { success: true } : { success: false, error: 'no_purchases_found' };
  }

  async cancelSubscription(): Promise<PurchaseResult> {
    await this.simulateLatency(400);
    useSubscriptionStore.getState().cancel();
    return { success: true };
  }
}

export const subscriptionProvider: SubscriptionProvider = new MockSubscriptionProvider();
