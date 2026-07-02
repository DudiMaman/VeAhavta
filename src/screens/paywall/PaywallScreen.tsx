/**
 * PaywallScreen (2j) — the dark premium plans paywall, THE money screen.
 * Dark radial hero background + gold glow spots, X close (top-left in RTL),
 * pulsing Star of David in a ringed circle, gold-gradient "פרימיום" wordmark,
 * 4 staggered benefit rows, yearly/monthly plan cards, gold trial CTA.
 *
 * Product rule: dismissible with X, but every premium action re-opens it
 * (see usePremiumGate) until the user subscribes.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, gradients, spacing } from '../../constants/theme';
import { Screen } from '../../components/Screen';
import { PrimaryButton } from '../../components/PrimaryButton';
import { GoldGradientText } from '../../components/GoldGradientText';
import { CheckIcon, CloseIcon, StarOfDavidIcon } from '../../components/icons';
import { subscriptionProvider } from '../../services/subscription';
import { PLAN_PRICING, type SubscriptionPlan } from '../../stores/subscriptionStore';

type Props = NativeStackScreenProps<RootStackParamList, 'Paywall'>;

/* ------------------------------------------------------------- palette --- */

/** rgba() from a #RRGGBB theme hex — keeps color sources in theme.ts */
const rgba = (hex: string, alpha: number) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
};

/** Warm on-dark text tone — exact value from design 2j (rgba(250,248,244,…)); not yet a theme token */
const WARM_WHITE = '#FAF8F4';

const BENEFIT_KEYS = ['paywall.benefit1', 'paywall.benefit2', 'paywall.benefit3', 'paywall.benefit4'];

/* ---------------------------------------------------------- glow spots --- */

/** Radial glow circle — approximates the CSS radial-gradient background spots */
const GlowCircle = ({
  id,
  size,
  color,
  centerOpacity,
  edgeStop,
}: {
  id: string;
  size: number;
  color: string;
  centerOpacity: number;
  edgeStop: number;
}) => (
  <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
    <Defs>
      <RadialGradient id={id} cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor={color} stopOpacity={centerOpacity} />
        <Stop offset={String(edgeStop)} stopColor={color} stopOpacity={0} />
        <Stop offset="1" stopColor={color} stopOpacity={0} />
      </RadialGradient>
    </Defs>
    <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
  </Svg>
);

/* ----------------------------------------------------------- plan card --- */

interface PlanCardProps {
  selected: boolean;
  onPress: () => void;
  title: string;
  subtitle: string;
  price: string;
  per: string;
  badge?: string;
  badgeFloat?: Animated.Value;
}

const PlanCard = ({ selected, onPress, title, subtitle, price, per, badge, badgeFloat }: PlanCardProps) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [
      styles.planCard,
      selected ? styles.planCardSelected : styles.planCardIdle,
      pressed && { transform: [{ scale: 0.99 }] },
    ]}
  >
    {/* clipped translucent gradient fill (badge floats outside the bounds) */}
    <View style={styles.planFillClip} pointerEvents="none">
      <LinearGradient
        colors={
          selected
            ? ['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.04)']
            : ['rgba(255,255,255,0.05)', 'rgba(255,255,255,0.02)']
        }
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.4, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          styles.insetHighlight,
          { backgroundColor: selected ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.06)' },
        ]}
      />
    </View>

    {badge != null && badgeFloat != null && (
      <Animated.View
        style={[
          styles.trialBadge,
          {
            transform: [
              { translateY: badgeFloat.interpolate({ inputRange: [0, 1], outputRange: [0, 7] }) },
            ],
          },
        ]}
      >
        <LinearGradient
          colors={[colors.gold400, colors.gold700]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: 99 }]}
        />
        <Text style={styles.trialBadgeText}>{badge}</Text>
      </Animated.View>
    )}

    {/* radio */}
    {selected ? (
      <View style={styles.radioSelected}>
        <View style={styles.radioDotClip}>
          <LinearGradient
            colors={[colors.gold400, colors.gold700]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        </View>
      </View>
    ) : (
      <View style={styles.radioIdle} />
    )}

    <View style={styles.planTexts}>
      <Text style={[styles.planTitle, !selected && styles.planTitleIdle]}>{title}</Text>
      <Text style={[styles.planSubtitle, !selected && { color: rgba(WARM_WHITE, 0.55) }]}>{subtitle}</Text>
    </View>

    <View style={styles.planPriceCol}>
      <Text style={[styles.planPrice, !selected && { color: rgba(WARM_WHITE, 0.9) }]}>{price}</Text>
      <Text style={styles.planPer}>{per}</Text>
    </View>
  </Pressable>
);

/* ---------------------------------------------------------------- screen --- */

const PaywallScreen = ({ navigation }: Props) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan>('yearly');
  const [purchasing, setPurchasing] = useState(false);
  const [restoring, setRestoring] = useState(false);

  /* ---- infinite animations (spec: vglow 5s, vdrift 12s, vpulse 5s, vfloat2 4s) ---- */
  const glow = useRef(new Animated.Value(0)).current;
  const drift = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const badgeFloat = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = (v: Animated.Value, duration: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(v, { toValue: 1, duration, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ])
      );
    const loops = [loop(glow, 2500), loop(drift, 6000), loop(pulse, 2500), loop(badgeFloat, 2000)];
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [glow, drift, pulse, badgeFloat]);

  /* ---- one-shot staggered rise on the benefit rows (spec: vrise .6s, 0.1s steps) ---- */
  const benefitRises = useRef(BENEFIT_KEYS.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    Animated.parallel(
      benefitRises.map((v, i) =>
        Animated.timing(v, {
          toValue: 1,
          duration: 600,
          delay: 150 + i * 100,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        })
      )
    ).start();
  }, [benefitRises]);

  const rise = (v: Animated.Value) => ({
    opacity: v,
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
  });

  /* --------------------------------------------------------------- actions --- */

  const close = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.replace('Main');
  }, [navigation]);

  const selectPlan = (plan: SubscriptionPlan) => {
    Haptics.selectionAsync();
    setSelectedPlan(plan);
  };

  const onStartTrial = async () => {
    if (purchasing) return;
    setPurchasing(true);
    const result = await subscriptionProvider.purchaseWithTrial(selectedPlan);
    setPurchasing(false);
    if (result.success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      close();
    } else {
      Alert.alert(t('paywall.purchaseError'));
    }
  };

  const onRestore = async () => {
    if (restoring) return;
    setRestoring(true);
    const result = await subscriptionProvider.restorePurchases();
    setRestoring(false);
    if (result.success) {
      Alert.alert(t('paywall.restoreSuccess'), undefined, [{ text: t('common.done'), onPress: close }]);
    } else {
      Alert.alert(t('paywall.restoreEmpty'));
    }
  };

  const yearly = PLAN_PRICING.yearly;
  const monthly = PLAN_PRICING.monthly;

  return (
    <Screen variant="dark">
      {/* --- background glow spots (behind everything) --- */}
      <View style={styles.topGlowWrap} pointerEvents="none">
        <Animated.View
          style={{ opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.85] }) }}
        >
          {/* radial rgba(210,178,108,.2) → transparent 64% (2j) */}
          <GlowCircle id="pwGlowTop" size={480} color={gradients.ctaGold[1]} centerOpacity={0.2} edgeStop={0.64} />
        </Animated.View>
      </View>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.bottomGlow,
          {
            transform: [
              { translateX: drift.interpolate({ inputRange: [0, 1], outputRange: [0, 12] }) },
              { translateY: drift.interpolate({ inputRange: [0, 1], outputRange: [0, 9] }) },
            ],
          },
        ]}
      >
        {/* radial rgba(34,73,122,.5) → transparent 70% (2j) */}
        <GlowCircle id="pwGlowBottom" size={360} color={colors.blue500b} centerOpacity={0.5} edgeStop={0.7} />
      </Animated.View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top + 10, spacing.safeTop),
            paddingBottom: Math.max(insets.bottom + 12, 46),
          },
        ]}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* --- X close (flex-end → left in RTL) --- */}
        <View style={styles.closeRow}>
          <Pressable
            onPress={close}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            style={({ pressed }) => [styles.closeBtn, pressed && { opacity: 0.7 }]}
          >
            <View style={styles.closeBtnHighlight} />
            <CloseIcon size={13} color="rgba(255,255,255,0.7)" strokeWidth={2} />
          </Pressable>
        </View>

        {/* --- hero: pulsing Star of David in a ringed circle + title --- */}
        <View style={styles.hero}>
          <Animated.View
            style={[
              styles.starRing,
              {
                opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.88] }),
                transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }],
              },
            ]}
          >
            <StarOfDavidIcon size={40} color={colors.gold500} strokeWidth={1.2} />
          </Animated.View>
          <View style={styles.titleRow}>
            <Text style={styles.titleBrand}>{t('common.appName')}</Text>
            <GoldGradientText text={t('common.premium')} fontSize={32} width={150} letterSpacing={0} />
          </View>
          <Text style={styles.subtitle}>{t('paywall.premiumSubtitle')}</Text>
        </View>

        {/* --- benefits (staggered rise) --- */}
        <View style={styles.benefits}>
          {BENEFIT_KEYS.map((key, i) => (
            <Animated.View key={key} style={[styles.benefitRow, rise(benefitRises[i])]}>
              <View style={styles.benefitCheck}>
                <LinearGradient
                  colors={[rgba(colors.gold400, 0.35), rgba(colors.gold600, 0.15)]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <CheckIcon size={11} color={colors.gold500} strokeWidth={2.6} />
              </View>
              <Text style={styles.benefitText}>{t(key)}</Text>
            </Animated.View>
          ))}
        </View>

        {/* --- plan cards --- */}
        <View style={styles.plans}>
          <PlanCard
            selected={selectedPlan === 'yearly'}
            onPress={() => selectPlan('yearly')}
            title={t('paywall.yearly')}
            subtitle={t('paywall.yearlyDetail', {
              perMonth: yearly.perMonth.toFixed(2),
              savings: yearly.savingsPercent,
            })}
            price={`${yearly.price.toFixed(2)} ${yearly.currency}`}
            per={t('paywall.perYear')}
            badge={t('paywall.trialBadge')}
            badgeFloat={badgeFloat}
          />
          <PlanCard
            selected={selectedPlan === 'monthly'}
            onPress={() => selectPlan('monthly')}
            title={t('paywall.monthly')}
            subtitle={t('paywall.monthlyDetail')}
            price={`${monthly.price.toFixed(2)} ${monthly.currency}`}
            per={t('paywall.perMonth')}
          />
        </View>

        {/* --- footer: gold CTA + trial note + legal links --- */}
        <View style={styles.footer}>
          <PrimaryButton
            title={t('paywall.startTrial')}
            onPress={onStartTrial}
            variant="gold"
            loading={purchasing}
          />
          <Text style={styles.trialNote}>{t('paywall.trialNote')}</Text>
          <View style={styles.linksRow}>
            {/* TODO: wire terms/privacy to legal URLs once available */}
            <Pressable hitSlop={8} onPress={() => {}}>
              <Text style={styles.linkText}>{t('paywall.terms')}</Text>
            </Pressable>
            <Text style={styles.linkText}>·</Text>
            <Pressable hitSlop={8} onPress={() => {}}>
              <Text style={styles.linkText}>{t('paywall.privacy')}</Text>
            </Pressable>
            <Text style={styles.linkText}>·</Text>
            <Pressable hitSlop={8} onPress={onRestore} disabled={restoring}>
              <Text style={[styles.linkText, restoring && { opacity: 0.5 }]}>{t('paywall.restore')}</Text>
            </Pressable>
          </View>
          <Pressable hitSlop={8} onPress={() => navigation.navigate('PaywallCompare')} style={styles.compareLink}>
            <Text style={styles.compareLinkText}>{t('paywall.compareLink')}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </Screen>
  );
};

export default PaywallScreen;

/* ---------------------------------------------------------------- styles --- */

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.screenX,
  },
  topGlowWrap: {
    position: 'absolute',
    top: -140,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  bottomGlow: {
    position: 'absolute',
    bottom: -160,
    right: -120,
  },
  closeRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  closeBtnHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  hero: {
    alignItems: 'center',
    gap: 10,
    marginTop: 2,
  },
  starRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1,
    borderColor: rgba(colors.gold500, 0.35),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: rgba(colors.gold500, 0.06),
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  titleBrand: {
    fontFamily: fonts.david,
    fontSize: 32,
    lineHeight: 40,
    color: WARM_WHITE,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: fonts.heeboLight,
    fontSize: 14,
    color: rgba(WARM_WHITE, 0.7),
    textAlign: 'center',
  },
  benefits: {
    marginTop: 24,
    paddingHorizontal: 6,
    gap: 12,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  benefitCheck: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0,
  },
  benefitText: {
    flex: 1,
    fontFamily: fonts.heebo,
    fontSize: 14.5,
    color: rgba(WARM_WHITE, 0.92),
    textAlign: 'right',
  },
  plans: {
    marginTop: 26,
    gap: 12,
  },
  planCard: {
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  planCardSelected: {
    borderWidth: 1.5,
    borderColor: rgba(colors.gold500, 0.9),
    // 2j: 0 18px 40px rgba(0,0,0,.3) — dominant far shadow on the dark bg
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
  },
  planCardIdle: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 4,
  },
  planFillClip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 16,
    overflow: 'hidden',
  },
  insetHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
  },
  trialBadge: {
    position: 'absolute',
    top: -11,
    start: 16,
    borderRadius: 99,
    paddingVertical: 3,
    paddingHorizontal: 12,
    shadowColor: colors.gold700,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 5,
  },
  trialBadgeText: {
    fontFamily: fonts.heeboBold,
    fontSize: 11.5,
    color: colors.blue700,
  },
  radioSelected: {
    width: 21,
    height: 21,
    borderRadius: 10.5,
    borderWidth: 2,
    borderColor: colors.gold500,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  radioDotClip: {
    width: 11,
    height: 11,
    borderRadius: 5.5,
    overflow: 'hidden',
  },
  radioIdle: {
    width: 21,
    height: 21,
    borderRadius: 10.5,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
    flexShrink: 0,
  },
  planTexts: {
    flex: 1,
    gap: 1,
  },
  planTitle: {
    fontFamily: fonts.heeboBold,
    fontSize: 16,
    color: WARM_WHITE,
    textAlign: 'right',
  },
  planTitleIdle: {
    fontFamily: fonts.heeboSemi,
    color: rgba(WARM_WHITE, 0.9),
  },
  planSubtitle: {
    fontFamily: fonts.heebo,
    fontSize: 12.5,
    color: rgba(WARM_WHITE, 0.65),
    textAlign: 'right',
  },
  planPriceCol: {
    alignItems: 'flex-end',
  },
  planPrice: {
    fontFamily: fonts.heeboBold,
    fontSize: 18,
    color: WARM_WHITE,
  },
  planPer: {
    fontFamily: fonts.heebo,
    fontSize: 11.5,
    color: rgba(WARM_WHITE, 0.55),
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 26,
    gap: 12,
  },
  trialNote: {
    fontFamily: fonts.heebo,
    fontSize: 12,
    color: rgba(WARM_WHITE, 0.55),
    textAlign: 'center',
  },
  linksRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 18,
  },
  linkText: {
    fontFamily: fonts.heebo,
    fontSize: 11.5,
    color: rgba(WARM_WHITE, 0.4),
  },
  compareLink: {
    alignSelf: 'center',
    marginTop: 2,
  },
  compareLinkText: {
    fontFamily: fonts.heeboMedium,
    fontSize: 12.5,
    color: rgba(colors.gold500, 0.85),
  },
});
