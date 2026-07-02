/**
 * MitzvaDetailScreen — reading view for a single mitzva/custom item.
 *
 * No dedicated design chunk — follows the 2p parchment-card language:
 * warm parchment gradient card (radius 22, gold 2.5px top accent, gold-tint
 * border, gold-tinted far shadow, animated gold glow spot in the corner).
 * ScreenHeader: item title + category Hebrew title. Body: paragraphs split
 * on blank lines (Heebo 15.5 / 26 ink, right-aligned), then a gold-tint
 * source pill (small ScrollIcon + item.source). Bottom bar: prev/next item
 * within the category — RTL like the Tehillim reader ("next" points LEFT,
 * replaces route params in place), disabled at the edges. Free users see the
 * first paragraph fading into the parchment plus the lock card with a gold
 * CTA — the paywall re-opens on every attempt (usePremiumGate).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Defs, RadialGradient as SvgRadialGradient, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, gradients, radii, spacing } from '../../constants/theme';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import { ScreenHeader } from '../../components/ScreenHeader';
import { PrimaryButton } from '../../components/PrimaryButton';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  LockIcon,
  ScrollIcon,
  StarOfDavidIcon,
} from '../../components/icons';
import { usePremiumGate } from '../../hooks/usePremiumGate';
import { getCategory } from '../../content/mitzvot';
import type { MitzvaItem } from '../../content/types';

type Props = NativeStackScreenProps<RootStackParamList, 'MitzvaDetail'>;

/* ------------------------------------------------------------- palette --- */

/** rgba() from a #RRGGBB theme hex — keeps color sources in theme.ts */
const rgba = (hex: string, alpha: number) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
};

/** Mid gold of the 2p glow spots — radial rgba(210,178,108,…); matches gradients.ctaGold[1] */
const GLOW_GOLD = gradients.ctaGold[1];

/** Split the halachic body into paragraphs on blank lines */
const toParagraphs = (body: string): string[] =>
  body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

/* ------------------------------------------------- local decorative bits --- */

/**
 * Pulsing radial glow spot — approximates the 2p CSS
 * radial-gradient(circle, rgba(210,178,108,.22) 0%, transparent 70%)
 * animated with vglow (opacity .35→.85, 5s ease-in-out infinite).
 */
const GlowSpot = ({
  id,
  size,
  centerOpacity,
  duration,
  style,
}: {
  id: string;
  size: number;
  centerOpacity: number;
  duration: number;
  style: object;
}) => {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: duration / 2, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: duration / 2, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [v, duration]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[style, { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.85] }) }]}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Defs>
          <SvgRadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={GLOW_GOLD} stopOpacity={centerOpacity} />
            <Stop offset="0.7" stopColor={GLOW_GOLD} stopOpacity={0} />
            <Stop offset="1" stopColor={GLOW_GOLD} stopOpacity={0} />
          </SvgRadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
};

/** One-shot rise-in (vrise: translateY 16 → 0 + fade, 0.6s) */
const RiseIn = ({ delay, children }: { delay: number; children: React.ReactNode }) => {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 600,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [v, delay]);
  return (
    <Animated.View
      style={{
        opacity: v,
        transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
};

/* ---------------------------------------------------------------- screen --- */

const MitzvaDetailScreen = ({ route, navigation }: Props) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { isPremium } = usePremiumGate();

  const { categoryId, itemId } = route.params;
  const category = useMemo(() => getCategory(categoryId), [categoryId]);
  const index = useMemo(
    () => (category ? category.items.findIndex((i: MitzvaItem) => i.id === itemId) : -1),
    [category, itemId]
  );
  const item = index >= 0 ? category?.items[index] : undefined;

  const scrollRef = useRef<ScrollView>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [itemId]);

  const [glowKey] = useState(() => `mv-glow-${Math.random().toString(36).slice(2, 8)}`);

  /** Prev/next replace the params in place — no stack growth, no re-push animation */
  const goTo = (target: number) => {
    if (!category || target < 0 || target >= category.items.length) return;
    Haptics.selectionAsync();
    navigation.setParams({ itemId: category.items[target].id });
  };

  /* ------------------------------------------------------- empty state --- */

  if (!category || !item) {
    return (
      <Screen>
        <ScreenHeader title={t('mitzvot.title')} />
        <View style={styles.emptyWrap}>
          <StarOfDavidIcon size={44} color={colors.gold500} strokeWidth={1.2} />
          {/* i18n: no key for a missing item — Hebrew literal, reported */}
          <Text style={styles.emptyText}>{t('mitzvot.notFound')}</Text>
        </View>
      </Screen>
    );
  }

  const paragraphs = toParagraphs(item.body);
  const unlocked = isPremium;
  const visibleParagraphs = unlocked ? paragraphs : paragraphs.slice(0, 1);
  const total = category.items.length;

  return (
    <Screen>
      <ScreenHeader title={item.title} subtitle={category.titleHe} />

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* --- parchment reading card (2p daily-content language) --- */}
        <RiseIn delay={40}>
          <Card
            variant="parchment"
            radius={radii.cardLg}
            style={styles.parchment}
            contentStyle={styles.parchmentContent}
          >
            <GlowSpot
              id={glowKey}
              size={170}
              centerOpacity={0.22}
              duration={5000}
              style={styles.cornerGlow}
            />

            <View style={styles.bodyBlock}>
              {visibleParagraphs.map((paragraph, i) => (
                <Text key={i} style={styles.paragraph}>
                  {paragraph}
                </Text>
              ))}
            </View>

            {/* gold-tint source pill — premium readers only see the full item */}
            {unlocked && item.source ? (
              <View style={styles.sourceChip}>
                <LinearGradient
                  colors={[rgba(colors.gold400, 0.35), rgba(colors.gold600, 0.18)]}
                  start={{ x: 0.15, y: 0 }}
                  end={{ x: 0.85, y: 1 }}
                  style={[StyleSheet.absoluteFill, { borderRadius: radii.chip }]}
                />
                <ScrollIcon size={13} color={colors.gold800} strokeWidth={1.5} />
                <Text style={styles.sourceText}>{item.source}</Text>
              </View>
            ) : null}

            {/* free users: the teaser fades into the parchment */}
            {!unlocked && (
              <LinearGradient
                colors={[rgba(colors.parchmentBottom, 0), colors.parchmentBottom]}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={styles.teaserFade}
                pointerEvents="none"
              />
            )}
          </Card>
        </RiseIn>

        {/* --- free-tier lock card, like the other readers --- */}
        {!unlocked && (
          <RiseIn delay={140}>
            <Card emphasized radius={radii.cardLg} style={styles.lockCard} contentStyle={styles.lockContent}>
              <View style={styles.lockBadge}>
                <LinearGradient
                  colors={[rgba(colors.gold400, 0.3), rgba(colors.gold600, 0.14)]}
                  start={{ x: 0.15, y: 0 }}
                  end={{ x: 0.85, y: 1 }}
                  style={[StyleSheet.absoluteFill, { borderRadius: 23 }]}
                />
                <LockIcon size={20} color={colors.gold800} strokeWidth={1.6} />
              </View>
              <Text style={styles.lockTitle}>{t('paywall.lockedTitle')}</Text>
              <Text style={styles.lockSubtitle}>{t('paywall.lockedSubtitle')}</Text>
              <PrimaryButton
                title={t('paywall.upgrade')}
                variant="gold"
                height={50}
                onPress={() => navigation.navigate('Paywall')}
                style={styles.lockCta}
              />
            </Card>
          </RiseIn>
        )}
      </ScrollView>

      {/* --- bottom item nav: prev right / next left, RTL like the Tehillim reader --- */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <Pressable
          onPress={() => goTo(index - 1)}
          disabled={index <= 0}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={index > 0 ? category.items[index - 1].title : item.title}
          style={({ pressed }) => [
            styles.navBtn,
            index <= 0 && styles.navBtnDisabled,
            pressed && styles.pressedFade,
          ]}
        >
          <ChevronRightIcon size={20} color={colors.ink} />
        </Pressable>

        <Text style={styles.bottomLabel}>
          {index + 1} {t('common.of')} {total}
        </Text>

        <Pressable
          onPress={() => goTo(index + 1)}
          disabled={index >= total - 1}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={index < total - 1 ? category.items[index + 1].title : item.title}
          style={({ pressed }) => [
            styles.navBtn,
            index >= total - 1 && styles.navBtnDisabled,
            pressed && styles.pressedFade,
          ]}
        >
          <ChevronLeftIcon size={20} color={colors.ink} />
        </Pressable>
      </View>
    </Screen>
  );
};

export default MitzvaDetailScreen;

/* ---------------------------------------------------------------- styles --- */

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: spacing.screenX,
    paddingTop: 4,
    paddingBottom: 28,
  },
  pressedFade: {
    opacity: 0.7,
  },

  /* parchment card — 2p: gold-tint border, 2.5px gold top accent, gold far shadow */
  parchment: {
    borderColor: rgba(colors.gold600, 0.35),
    borderTopWidth: 2.5,
    borderTopColor: colors.gold500,
    // 2p: 0 3px 8px rgba(169,135,63,.1), 0 22px 48px rgba(169,135,63,.18)
    shadowColor: colors.gold800,
    shadowOffset: { width: 0, height: 22 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 7,
  },
  parchmentContent: {
    padding: 22,
    gap: 16,
  },
  cornerGlow: {
    position: 'absolute',
    top: -46,
    left: -46,
    width: 170,
    height: 170,
  },
  bodyBlock: {
    gap: 14,
  },
  paragraph: {
    fontFamily: fonts.heebo,
    fontSize: 15.5,
    lineHeight: 26,
    color: colors.ink,
    textAlign: 'right',
    writingDirection: 'rtl',
  },

  /* source pill */
  sourceChip: {
    flexDirection: 'row', // RTL: scroll icon renders right, source text left of it
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start', // logical start = right edge in RTL
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: radii.chip,
    overflow: 'hidden',
    marginTop: 2,
  },
  sourceText: {
    fontFamily: fonts.heeboBold,
    fontSize: 11.5,
    color: colors.gold800,
    textAlign: 'right',
  },

  /* free-tier lock */
  teaserFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 96,
  },
  lockCard: {
    marginTop: 14,
    borderColor: rgba(colors.gold600, 0.35),
  },
  lockContent: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 20,
    gap: 8,
  },
  lockBadge: {
    width: 46,
    height: 46,
    borderRadius: 23,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  lockTitle: {
    fontFamily: fonts.frank,
    fontSize: 17.5,
    lineHeight: 24,
    color: colors.ink,
    textAlign: 'center',
  },
  lockSubtitle: {
    fontFamily: fonts.heebo,
    fontSize: 13,
    lineHeight: 20,
    color: colors.body2,
    textAlign: 'center',
  },
  lockCta: {
    alignSelf: 'stretch',
    marginTop: 8,
  },

  /* bottom item nav — same warm bar language as the Tehillim reader */
  bottomBar: {
    flexDirection: 'row', // RTL: prev right, label center, next left
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screenX,
    paddingTop: 12,
    backgroundColor: rgba(colors.white, 0.92),
    borderTopWidth: 1,
    borderTopColor: colors.border,
    // 2n tab bar: 0 -10px 30px rgba(15,42,74,.06)
    shadowColor: colors.blue700,
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.06,
    shadowRadius: 15,
  },
  navBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    // spec card shadow (near layer): 0 1px 3px rgba(15,42,74,.04)
    shadowColor: colors.blue700,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  navBtnDisabled: {
    opacity: 0.35,
  },
  bottomLabel: {
    fontFamily: fonts.heeboMedium,
    fontSize: 13,
    color: colors.muted,
  },

  /* empty state */
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingHorizontal: spacing.screenX,
    paddingBottom: 80,
  },
  emptyText: {
    fontFamily: fonts.frankMedium,
    fontSize: 17,
    color: colors.muted,
    textAlign: 'center',
  },
});
