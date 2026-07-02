/**
 * PaywallCompareScreen (2k) — the light free-vs-premium comparison paywall.
 * X close, David Libre title, 6-row comparison table (free: check only for
 * zmanim, dash for the rest; premium: gold checks), gold-tint trial banner,
 * blue upgrade CTA and a "continue free" ghost link.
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
import Svg, { Path, Polygon } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, spacing } from '../../constants/theme';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import { PrimaryButton } from '../../components/PrimaryButton';
import { CheckIcon, CloseIcon, StarOfDavidIcon } from '../../components/icons';
import { subscriptionProvider } from '../../services/subscription';

type Props = NativeStackScreenProps<RootStackParamList, 'PaywallCompare'>;

/* ------------------------------------------------------------- palette --- */

/** rgba() from a #RRGGBB theme hex — keeps color sources in theme.ts */
const rgba = (hex: string, alpha: number) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
};

// Exact 2k values not yet covered by theme tokens:
const TABLE_HEADER_TOP = '#FAF8F4'; // header row gradient top
const TABLE_HEADER_BORDER = '#F0EBE0'; // header row bottom border
const BANNER_TEXT = '#7A6534'; // trial banner text

/** Feature rows — free column has a check only for zmanim (2k) */
const FEATURES: { key: string; free: boolean }[] = [
  { key: 'paywall.featZmanim', free: true },
  { key: 'paywall.featReminders', free: false },
  { key: 'paywall.featDaily', free: false },
  { key: 'paywall.featShabbat', free: false },
  { key: 'paywall.featTehilim', free: false },
  { key: 'paywall.featNoAds', free: false },
];

/* --------------------------------------------------------- local icons --- */

/** Dash — the "not included" mark in the free column (2k) */
const DashIcon = ({ size = 13, color = colors.dotInactive }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M6 12h12" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
  </Svg>
);

/** Filled four-point sparkle from the trial banner (2k) */
const SparkleFilledIcon = ({ size = 18, color = colors.gold600 }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Polygon points="12,2 14.4,9.6 22,12 14.4,14.4 12,22 9.6,14.4 2,12 9.6,9.6" fill={color} />
  </Svg>
);

/* ---------------------------------------------------------------- screen --- */

const PaywallCompareScreen = ({ navigation }: Props) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [purchasing, setPurchasing] = useState(false);

  /* ---- one-shot rise-in: title, then card 0.1s later (spec: vrise .6s) ---- */
  const titleRise = useRef(new Animated.Value(0)).current;
  const cardRise = useRef(new Animated.Value(0)).current;
  /* ---- infinite subtle pulse on the banner sparkle (spec: vpulse 4s) ---- */
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(titleRise, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(cardRise, { toValue: 1, duration: 600, delay: 100, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 2000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 2000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [titleRise, cardRise, pulse]);

  const rise = (v: Animated.Value) => ({
    opacity: v,
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
  });

  /* --------------------------------------------------------------- actions --- */

  const close = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.replace('Main');
  }, [navigation]);

  const onUpgrade = async () => {
    if (purchasing) return;
    setPurchasing(true);
    const result = await subscriptionProvider.purchase('yearly');
    setPurchasing(false);
    if (result.success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      close();
    } else {
      Alert.alert(t('paywall.purchaseError'));
    }
  };

  return (
    <Screen>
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
            <CloseIcon size={13} color={colors.muted} strokeWidth={2} />
          </Pressable>
        </View>

        {/* --- title --- */}
        <Animated.View style={[styles.titleBlock, rise(titleRise)]}>
          <Text style={styles.title}>{t('paywall.compareTitle')}</Text>
          <Text style={styles.subtitle}>{t('paywall.compareSubtitle')}</Text>
        </Animated.View>

        {/* --- comparison table --- */}
        <Animated.View style={rise(cardRise)}>
          <Card radius={20} emphasized style={styles.tableCard} contentStyle={styles.tableContent}>
            {/* header row */}
            <View style={styles.tableHeader}>
              <LinearGradient
                colors={[TABLE_HEADER_TOP, colors.divider]}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Text style={styles.headerFeature}>{t('paywall.featureColumn')}</Text>
              <Text style={styles.headerFree}>{t('paywall.freeColumn')}</Text>
              <View style={styles.headerPremiumCell}>
                <View style={styles.premiumPill}>
                  <LinearGradient
                    colors={[rgba(colors.gold400, 0.32), rgba(colors.gold600, 0.16)]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <StarOfDavidIcon size={11} color={colors.gold800} strokeWidth={1.8} />
                  <Text style={styles.premiumPillText}>{t('paywall.premiumColumn')}</Text>
                </View>
              </View>
            </View>

            {/* feature rows */}
            {FEATURES.map(({ key, free }, i) => (
              <View key={key} style={[styles.featureRow, i < FEATURES.length - 1 && styles.featureRowBorder]}>
                <Text style={styles.featureLabel}>{t(key)}</Text>
                <View style={styles.freeCell}>
                  {free ? (
                    <CheckIcon size={15} color={colors.muted3} strokeWidth={2.4} />
                  ) : (
                    <DashIcon />
                  )}
                </View>
                <View style={styles.premiumCell}>
                  <CheckIcon size={15} color={colors.gold600} strokeWidth={2.4} />
                </View>
              </View>
            ))}
          </Card>
        </Animated.View>

        {/* --- gold-tint trial banner --- */}
        <View style={styles.banner}>
          <LinearGradient
            colors={[rgba(colors.gold400, 0.18), rgba(colors.gold600, 0.08)]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 15 }]}
          />
          <Animated.View
            style={{
              opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.88] }),
              transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }],
            }}
          >
            <SparkleFilledIcon />
          </Animated.View>
          <Text style={styles.bannerText}>{t('paywall.trialBanner')}</Text>
        </View>

        {/* --- footer: blue CTA + ghost link --- */}
        <View style={styles.footer}>
          <PrimaryButton title={t('paywall.upgrade')} onPress={onUpgrade} loading={purchasing} />
          <Pressable hitSlop={8} onPress={close} style={styles.ghostLink}>
            {({ pressed }) => (
              <Text style={[styles.ghostLinkText, pressed && { opacity: 0.6 }]}>
                {t('paywall.continueFree')}
              </Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </Screen>
  );
};

export default PaywallCompareScreen;

/* ---------------------------------------------------------------- styles --- */

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.screenX,
  },
  closeRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: rgba(colors.blue700, 0.06),
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    marginTop: 6,
    gap: 8,
  },
  title: {
    fontFamily: fonts.david,
    fontSize: 29,
    lineHeight: 38,
    color: colors.ink,
    textAlign: 'right',
  },
  subtitle: {
    fontFamily: fonts.heeboLight,
    fontSize: 14.5,
    color: colors.muted,
    textAlign: 'right',
  },
  tableCard: {
    marginTop: 22,
  },
  tableContent: {
    padding: 0,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: TABLE_HEADER_BORDER,
    overflow: 'hidden',
  },
  headerFeature: {
    flex: 1,
    fontFamily: fonts.heeboSemi,
    fontSize: 12.5,
    color: colors.muted3,
    textAlign: 'right',
  },
  headerFree: {
    width: 64,
    fontFamily: fonts.heeboSemi,
    fontSize: 12.5,
    color: colors.muted3,
    textAlign: 'center',
  },
  headerPremiumCell: {
    width: 84,
  },
  premiumPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 5,
    borderRadius: 99,
    overflow: 'hidden',
  },
  premiumPillText: {
    fontFamily: fonts.heeboBold,
    fontSize: 12,
    color: colors.gold800,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  featureRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  featureLabel: {
    flex: 1,
    fontFamily: fonts.heebo,
    fontSize: 14,
    color: colors.ink,
    textAlign: 'right',
  },
  freeCell: {
    width: 64,
    alignItems: 'center',
  },
  premiumCell: {
    width: 84,
    alignItems: 'center',
  },
  banner: {
    marginTop: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: rgba(colors.gold600, 0.3),
    paddingVertical: 13,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bannerText: {
    flex: 1,
    fontFamily: fonts.heebo,
    fontSize: 13,
    lineHeight: 19.5,
    color: BANNER_TEXT,
    textAlign: 'right',
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 26,
    gap: 12,
  },
  ghostLink: {
    alignSelf: 'center',
  },
  ghostLinkText: {
    fontFamily: fonts.heeboMedium,
    fontSize: 13.5,
    color: colors.muted2,
    textAlign: 'center',
  },
});
