/**
 * PrayersScreen — pushed list of all prayers.
 *
 * Follows the 2m/2p design language: a "מומלץ עכשיו" emphasized card for the
 * prayer matching the current halachic window (gold gradient icon badge,
 * Frank Ruhl title, blue mini-CTA), then the full PRAYERS list as card rows
 * (tinted 40px icon badge, title + subtitle, trailing lock for gated prayers
 * or a forward chevron). Premium prayers route through usePremiumGate —
 * the free prayer (shema) navigates directly.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Defs, Path, RadialGradient as SvgRadialGradient, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, gradients, radii, spacing } from '../../constants/theme';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import { ScreenHeader } from '../../components/ScreenHeader';
import {
  ChevronLeftIcon,
  LockIcon,
  MoonIcon,
  StarOfDavidIcon,
  SunIcon,
  type IconProps,
} from '../../components/icons';
import { usePremiumGate } from '../../hooks/usePremiumGate';
import { useLocation } from '../../hooks/useZmanim';
import { getCurrentPrayerWindow } from '../../services/zmanim';
import { PRAYERS } from '../../content/prayers';
import type { Prayer } from '../../content/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Prayers'>;

/* ------------------------------------------------------------- palette --- */

/** rgba() from a #RRGGBB theme hex — keeps color sources in theme.ts */
const rgba = (hex: string, alpha: number) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
};

/** Row-card trailing chevron gray — exact value from design 2p (#B7BCC7); not yet a theme token */
const CHEVRON_GRAY = '#B7BCC7';
/** Mid gold of the glow spots — 2p radial rgba(210,178,108,…); matches gradients.ctaGold[1] */
const GLOW_GOLD = gradients.ctaGold[1];

/* --------------------------------------------------- local prayer icons --- */
/* Thin-stroke (1.5–1.7) icons that exist only on this screen — sunset,
 * sunrise, bread, road, sleeping moon — matching the 2m/2n SVG language. */

const SunsetIcon = ({ size = 24, color = colors.gold800, strokeWidth = 1.7 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M4 16.5h16M8.2 16.5a3.8 3.8 0 0 1 7.6 0"
      fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round"
    />
    <Path
      d="M12 8.5v2M6 10.5l1.4 1.4M18 10.5l-1.4 1.4"
      fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round"
    />
  </Svg>
);

const SunriseIcon = ({ size = 24, color = colors.gold800, strokeWidth = 1.6 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M4 17h16M12 13a4 4 0 0 1 4 4H8a4 4 0 0 1 4-4z"
      fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
    />
    <Path
      d="M12 5v3M5.5 8.5L7 10M18.5 8.5L17 10"
      fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round"
    />
  </Svg>
);

const BreadIcon = ({ size = 24, color = colors.blue700, strokeWidth = 1.6 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M4.5 14.2c0-4 3.4-6.7 7.5-6.7s7.5 2.7 7.5 6.7v2.6a1.6 1.6 0 0 1-1.6 1.6H6.1a1.6 1.6 0 0 1-1.6-1.6z"
      fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round"
    />
    <Path
      d="M8.6 10.6l1.1 1.7M12 10l0 2M15.4 10.6l-1.1 1.7"
      fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round"
    />
  </Svg>
);

const RoadIcon = ({ size = 24, color = colors.blue700, strokeWidth = 1.6 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M9.6 4.5L5.2 19.5M14.4 4.5l4.4 15"
      fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round"
    />
    <Path
      d="M12 6v2.2M12 11v2.4M12 16.2v2.8"
      fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round"
    />
  </Svg>
);

const SleepIcon = ({ size = 24, color = colors.blue700, strokeWidth = 1.6 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M17.5 13.6A7.2 7.2 0 0 1 8.6 4.9a7.2 7.2 0 1 0 8.9 8.7z"
      fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round"
    />
    <Path
      d="M16.6 4.6v3M15.1 6.1h3M19.6 9.2v2.2M18.5 10.3h2.2"
      fill="none" stroke={color} strokeWidth={strokeWidth * 0.85} strokeLinecap="round"
    />
  </Svg>
);

const PRAYER_ICONS: Record<Prayer['icon'], React.ComponentType<IconProps>> = {
  sun: SunIcon,
  sunset: SunsetIcon,
  moon: MoonIcon,
  shema: StarOfDavidIcon,
  bread: BreadIcon,
  road: RoadIcon,
  morning: SunriseIcon,
  sleep: SleepIcon,
};

/** Warm (gold-tinted) badges for the daytime/liturgical-star icons; blue tint otherwise */
const GOLD_BADGES = new Set<Prayer['icon']>(['sun', 'sunset', 'morning', 'shema']);

/* ------------------------------------------------- local decorative bits --- */

/**
 * Pulsing radial glow spot — approximates the CSS
 * radial-gradient(circle, rgba(210,178,108,α) 0%, transparent 70%)
 * animated with vglow (opacity .35→.85, ease-in-out infinite).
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

/** One-shot rise-in (vrise: translateY 16 → 0 + fade, 0.6s, staggered delays) */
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

const PrayersScreen = ({ navigation }: Props) => {
  const { t } = useTranslation();
  const { isPremium, gate } = usePremiumGate();
  const location = useLocation();

  /** The prayer matching the current halachic window (shacharit/mincha/arvit) */
  const recommended = useMemo<Prayer | undefined>(() => {
    const window = getCurrentPrayerWindow(location);
    return PRAYERS.find((p: Prayer) => p.window === window);
  }, [location]);

  const openPrayer = (prayer: Prayer) => {
    Haptics.selectionAsync();
    const go = () => navigation.navigate('PrayerReader', { prayerId: prayer.id });
    // Product rule: premium prayers always pass through the gate — the paywall
    // is dismissible but re-opens on every premium action until subscribed.
    if (prayer.premium) gate(go)();
    else go();
  };

  const RecommendedIcon = recommended ? PRAYER_ICONS[recommended.icon] : null;

  return (
    <Screen>
      <ScreenHeader title={t('prayers.title')} subtitle={t('prayers.subtitle')} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* --- recommended-now emphasized card --- */}
        {recommended && RecommendedIcon && (
          <RiseIn delay={50}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t('prayers.recommended')}</Text>
              <Pressable
                onPress={() => openPrayer(recommended)}
                accessibilityRole="button"
                accessibilityLabel={recommended.titleHe}
                style={({ pressed }) => pressed && styles.pressedScale}
              >
                <Card emphasized radius={radii.cardLg} style={styles.recCard} contentStyle={styles.recContent}>
                  <GlowSpot id="pr-glow-rec" size={140} centerOpacity={0.22} duration={5000} style={styles.recGlow} />
                  {/* gold gradient icon badge */}
                  <View style={styles.recBadge}>
                    <LinearGradient
                      colors={gradients.goldBadge}
                      locations={gradients.goldBadgeLocations}
                      start={{ x: 0.2, y: 0 }}
                      end={{ x: 0.8, y: 1 }}
                      style={[StyleSheet.absoluteFill, { borderRadius: 14 }]}
                    />
                    <View style={styles.recBadgeHighlight} />
                    <RecommendedIcon size={22} color={colors.white} strokeWidth={1.5} />
                  </View>
                  <View style={styles.recTexts}>
                    <Text style={styles.recTitle}>{recommended.titleHe}</Text>
                    <Text style={styles.recSub} numberOfLines={1}>
                      {recommended.subtitleHe}
                    </Text>
                  </View>
                  {/* blue mini-CTA */}
                  <View style={styles.recCta}>
                    <LinearGradient
                      colors={gradients.primaryButton}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0.9, y: 1 }}
                      style={[StyleSheet.absoluteFill, { borderRadius: 12 }]}
                    />
                    <View style={styles.recCtaHighlight} />
                    <Text style={styles.recCtaText}>{t('home.readNow')}</Text>
                    <ChevronLeftIcon size={12} color={colors.white} strokeWidth={2} />
                  </View>
                </Card>
              </Pressable>
            </View>
          </RiseIn>
        )}

        {/* --- full prayer list --- */}
        <RiseIn delay={150}>
          <View style={styles.section}>
            {/* i18n: no key for "all prayers" — Hebrew literal, reported */}
            <Text style={styles.sectionTitle}>{t('prayers.allPrayers')}</Text>
            <Card radius={radii.card} contentStyle={styles.listContent}>
              {PRAYERS.map((prayer: Prayer, idx: number) => {
                const Icon = PRAYER_ICONS[prayer.icon];
                const goldBadge = GOLD_BADGES.has(prayer.icon);
                const locked = prayer.premium && !isPremium;
                return (
                  <Pressable
                    key={prayer.id}
                    onPress={() => openPrayer(prayer)}
                    accessibilityRole="button"
                    accessibilityLabel={prayer.titleHe}
                    style={({ pressed }) => [styles.row, idx > 0 && styles.rowBorder, pressed && styles.pressedFade]}
                  >
                    <View style={styles.rowBadge}>
                      <LinearGradient
                        colors={
                          goldBadge
                            ? [rgba(colors.gold400, 0.3), rgba(colors.gold600, 0.14)]
                            : gradients.blueTint
                        }
                        start={{ x: 0.15, y: 0 }}
                        end={{ x: 0.85, y: 1 }}
                        style={[StyleSheet.absoluteFill, { borderRadius: 12 }]}
                      />
                      <Icon size={18} color={goldBadge ? colors.gold800 : colors.blue700} strokeWidth={1.6} />
                    </View>
                    <View style={styles.rowTexts}>
                      <Text style={styles.rowTitle}>{prayer.titleHe}</Text>
                      <Text style={styles.rowSub} numberOfLines={1}>
                        {prayer.subtitleHe}
                      </Text>
                    </View>
                    {locked ? (
                      <LockIcon size={15} color={colors.gold600} strokeWidth={1.7} />
                    ) : (
                      <ChevronLeftIcon size={15} color={CHEVRON_GRAY} strokeWidth={2} />
                    )}
                  </Pressable>
                );
              })}
            </Card>
          </View>
        </RiseIn>
      </ScrollView>
    </Screen>
  );
};

export default PrayersScreen;

/* ---------------------------------------------------------------- styles --- */

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: spacing.screenX,
    paddingTop: 6,
    paddingBottom: 32,
  },
  pressedScale: {
    transform: [{ scale: 0.98 }],
  },
  pressedFade: {
    opacity: 0.75,
  },
  section: {
    marginTop: 14,
    gap: 10,
  },
  sectionTitle: {
    fontFamily: fonts.heeboBold,
    fontSize: 15.5,
    color: colors.ink,
    textAlign: 'right',
  },

  /* recommended card */
  recCard: {
    // warm gold border accent for the emphasized card, per parchment cards in 2m/2p
    borderColor: rgba(colors.gold600, 0.35),
  },
  recContent: {
    flexDirection: 'row', // RTL: badge right → texts → CTA left
    alignItems: 'center',
    gap: 13,
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  recGlow: {
    position: 'absolute',
    top: -40,
    left: -40,
    width: 140,
    height: 140,
  },
  recBadge: {
    width: 46,
    height: 46,
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    // small-scale variant of the spec gold CTA shadow
    shadowColor: colors.gold700,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 9,
    elevation: 4,
  },
  recBadgeHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: rgba(colors.white, 0.55),
  },
  recTexts: {
    flex: 1,
    gap: 2,
  },
  recTitle: {
    fontFamily: fonts.frank,
    fontSize: 19,
    lineHeight: 25,
    color: colors.ink,
    textAlign: 'right',
  },
  recSub: {
    fontFamily: fonts.heebo,
    fontSize: 12.5,
    color: colors.muted2,
    textAlign: 'right',
  },
  recCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 12,
    overflow: 'hidden',
    paddingVertical: 8,
    paddingHorizontal: 13,
    // small-scale variant of the spec blue button shadow
    shadowColor: colors.blue700,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 9,
    elevation: 4,
    backgroundColor: colors.blue700,
  },
  recCtaHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: rgba(colors.white, 0.16),
  },
  recCtaText: {
    fontFamily: fonts.heeboSemi,
    fontSize: 12.5,
    color: colors.white,
  },

  /* prayer list rows */
  listContent: {
    padding: 0,
  },
  row: {
    flexDirection: 'row', // RTL: badge right → texts → trailing left
    alignItems: 'center',
    gap: 13,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  rowBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  rowTexts: {
    flex: 1,
    gap: 1,
  },
  rowTitle: {
    fontFamily: fonts.heeboSemi,
    fontSize: 14.5,
    color: colors.ink,
    textAlign: 'right',
  },
  rowSub: {
    fontFamily: fonts.heebo,
    fontSize: 12,
    color: colors.muted2,
    textAlign: 'right',
  },
});
