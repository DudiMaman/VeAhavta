/**
 * ShabbatScreen (2o) — שבת וחגים.
 *
 * Dark hero card: parsha name (Frank Ruhl white), Friday Hebrew date, a
 * pulsing "בעוד X ימים" gold chip, three translucent time cells (candle
 * lighting / Shabbat start / Shabbat end) and a Rabbeinu Tam row with a gold
 * reminder link (gated). Below: upcoming holidays list (42px gregorian date
 * cells, fasts in gold, trailing "בעוד X ימים" chip, tap gated → inline
 * expand) and the parchment "מנהגי התקופה" card whose body expands inline
 * (gated) from a 3-line preview. Entrance rise animations per the design.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Path, Polygon, Rect, RadialGradient as SvgRadialGradient, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { MainTabsParamList, RootStackParamList } from '../../navigation/types';
import { colors, fonts, gradients, radii, spacing } from '../../constants/theme';
import { Screen } from '../../components/Screen';
import { ChevronDownIcon, type IconProps } from '../../components/icons';
import { useLocation, useShabbatInfo } from '../../hooks/useZmanim';
import { usePremiumGate } from '../../hooks/usePremiumGate';
import { useSettingsStore } from '../../stores/settingsStore';
import { formatTime, getZmanimForDate } from '../../services/zmanim';
import { formatGregorianDate, getUpcomingHolidays, type HolidayItem } from '../../services/hebcal';
import { getSeasonalCustoms } from '../../content/dailyContent';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabsParamList, 'Shabbat'>,
  NativeStackScreenProps<RootStackParamList>
>;

/* -------------------------------------------------------------- palette --- */

/** rgba() from a #RRGGBB theme hex — keeps color sources in theme.ts */
const rgba = (hex: string, alpha: number) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
};

/** Warm on-dark text tone — exact value from design 2o (#FAF8F4); not a theme token */
const WARM_WHITE = '#FAF8F4';

/* ------------------------------------------------- local decorative bits --- */

/** Radial glow circle — approximates the CSS radial-gradient glow spot */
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
      <SvgRadialGradient id={id} cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor={color} stopOpacity={centerOpacity} />
        <Stop offset={String(edgeStop)} stopColor={color} stopOpacity={0} />
        <Stop offset="1" stopColor={color} stopOpacity={0} />
      </SvgRadialGradient>
    </Defs>
    <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
  </Svg>
);

/** נר — exact hero candle from design 2o (rect body + flame) */
const HeroCandleIcon = ({ size = 17, color = colors.gold500, strokeWidth = 1.5 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x="10" y="10.5" width="4" height="9.5" rx="1.4" fill="none" stroke={color} strokeWidth={strokeWidth} />
    <Path
      d="M12 3.4c1.5 1.9 2.3 3 2.3 4.1a2.3 2.3 0 1 1-4.6 0c0-1.1.8-2.2 2.3-4.1z"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
  </Svg>
);

/** שקיעה — exact sunset arc from design 2o (Shabbat start cell) */
const SunsetArcIcon = ({ size = 17, color = colors.gold500, strokeWidth = 1.5 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M4 16.5h16M8.2 16.5a3.8 3.8 0 0 1 7.6 0" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Path d="M6 19.5h12" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

/** כוכב הבדלה — exact 5-point star polygon from design 2o (Shabbat end cell) */
const HavdalahStarIcon = ({ size = 17, color = colors.gold500, strokeWidth = 1.3 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Polygon
      points="12,4 13.8,9.4 19.5,9.4 14.9,12.8 16.6,18.2 12,14.9 7.4,18.2 9.1,12.8 4.5,9.4 10.2,9.4"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
  </Svg>
);

/** ↗ — small outward arrow next to the gold reminder link */
const ArrowOutIcon = ({ size = 11, color = colors.gold500, strokeWidth = 1.8 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M7 17L17 7M9.5 7H17v7.5" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/* -------------------------------------------------------------- helpers --- */

/** Infinite there-and-back loop (CSS ease-in-out infinite alternate feel) */
const useLoopValue = (cycleMs: number, delayMs = 0) => {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const anim = Animated.sequence([
      Animated.delay(delayMs),
      Animated.loop(
        Animated.sequence([
          Animated.timing(v, {
            toValue: 1,
            duration: cycleMs / 2,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(v, {
            toValue: 0,
            duration: cycleMs / 2,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      ),
    ]);
    anim.start();
    return () => anim.stop();
  }, [v, cycleMs, delayMs]);
  return v;
};

/**
 * ExpandableSection — inline expand/collapse with a measured-height
 * animation. `collapsedHeight > 0` turns it into an animated line-clamp
 * (the customs body preview); 0 hides the content entirely when collapsed.
 */
const ExpandableSection = ({
  expanded,
  collapsedHeight = 0,
  children,
}: {
  expanded: boolean;
  collapsedHeight?: number;
  children: React.ReactNode;
}) => {
  const anim = useRef(new Animated.Value(expanded ? 1 : 0)).current;
  const [fullHeight, setFullHeight] = useState(0);

  useEffect(() => {
    Animated.timing(anim, {
      toValue: expanded ? 1 : 0,
      duration: 300,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: false, // height animation
    }).start();
  }, [anim, expanded]);

  const measured = fullHeight > 0 ? fullHeight : collapsedHeight;
  const height = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [Math.min(collapsedHeight, measured), measured],
  });
  const opacity = collapsedHeight === 0 ? anim : undefined;

  return (
    <Animated.View style={{ height, opacity, overflow: 'hidden' }}>
      <View
        onLayout={(e) => {
          const h = Math.ceil(e.nativeEvent.layout.height);
          if (h !== fullHeight) setFullHeight(h);
        }}
      >
        {children}
      </View>
    </Animated.View>
  );
};

const DAY_MS = 24 * 60 * 60 * 1000;
/** Customs body preview: 3 lines × 20px line-height (design: 13px/1.55) */
const CUSTOMS_PREVIEW_HEIGHT = 60;
const RISE_SECTIONS = 2;

/* --------------------------------------------------------------- screen --- */

const ShabbatScreen = ({ navigation }: Props) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { gate } = usePremiumGate();

  const location = useLocation();
  const shabbat = useShabbatInfo();
  const language = useSettingsStore((s) => s.language);

  const [expandedHoliday, setExpandedHoliday] = useState<string | null>(null);
  const [customsExpanded, setCustomsExpanded] = useState(false);

  /* --- data --- */

  const fridaySunset = useMemo(
    () => getZmanimForDate(location, shabbat.friday).find((z) => z.key === 'sunset')?.date ?? null,
    [location, shabbat.friday]
  );

  const rabbeinuTam = useMemo(
    () => getZmanimForDate(location, shabbat.saturday).find((z) => z.key === 'tzeitRT')?.date ?? null,
    [location, shabbat.saturday]
  );

  const holidays = useMemo(() => {
    const seen = new Set<string>();
    return getUpcomingHolidays(location, 90).filter((h) => {
      if (seen.has(h.titleHe)) return false;
      seen.add(h.titleHe);
      return true;
    });
  }, [location]);

  const customs = useMemo(() => getSeasonalCustoms(new Date()), []);

  /** "3–4 ביולי" — gregorian Friday–Saturday range */
  const gregorianRange = useMemo(() => {
    try {
      const fmt = new Intl.DateTimeFormat(language === 'he' ? 'he-IL' : language, {
        day: 'numeric',
        month: 'long',
      });
      if (shabbat.friday.getMonth() === shabbat.saturday.getMonth()) {
        return `${shabbat.friday.getDate()}–${fmt.format(shabbat.saturday)}`;
      }
      return `${fmt.format(shabbat.friday)} – ${fmt.format(shabbat.saturday)}`;
    } catch {
      return `${shabbat.friday.getDate()}–${shabbat.saturday.getDate()}`;
    }
  }, [language, shabbat.friday, shabbat.saturday]);

  const monthShort = useCallback(
    (date: Date) => {
      try {
        return new Intl.DateTimeFormat(language === 'he' ? 'he-IL' : language, { month: 'short' }).format(date);
      } catch {
        return `${date.getMonth() + 1}`;
      }
    },
    [language]
  );

  const daysToShabbat = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const friday = new Date(shabbat.friday);
    friday.setHours(0, 0, 0, 0);
    return Math.round((friday.getTime() - today.getTime()) / DAY_MS);
  }, [shabbat.friday]);

  const daysLabel = useCallback(
    (days: number) => {
      if (days <= 0) return t('common.today');
      if (days === 1) return t('common.tomorrow');
      return t('shabbat.inDays', { count: days });
    },
    [t]
  );

  const holidayTagKey = (h: HolidayItem) => {
    if (h.isFast) return 'shabbat.fast';
    if (h.categories.includes('roshchodesh')) return 'shabbat.roshChodesh';
    return 'shabbat.holiday';
  };

  const time = useCallback(
    (d: Date | null) => (d ? formatTime(d, location.timezone) : '—'),
    [location.timezone]
  );

  /* --- infinite animations (2o: vglow 5.5s, vpulse 4s) --- */
  const heroGlow = useLoopValue(5500);
  const chipPulse = useLoopValue(4000);

  /* --- one-shot staggered section rise (2o: vrise .6s at .15s / .25s) --- */
  const rises = useRef(Array.from({ length: RISE_SECTIONS }, () => new Animated.Value(0))).current;

  useEffect(() => {
    Animated.parallel(
      rises.map((v, i) =>
        Animated.timing(v, {
          toValue: 1,
          duration: 600,
          delay: 150 + i * 100,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        })
      )
    ).start();
  }, [rises]);

  const rise = (i: number) => ({
    opacity: rises[i],
    transform: [{ translateY: rises[i].interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
  });

  /* --------------------------------------------------------------- render --- */

  const timeCells: { key: string; icon: React.ReactNode; label: string; value: string }[] = [
    {
      key: 'candles',
      icon: <HeroCandleIcon size={17} color={colors.gold500} strokeWidth={1.5} />,
      label: t('shabbat.candleLighting'),
      value: time(shabbat.candleLighting),
    },
    {
      key: 'start',
      icon: <SunsetArcIcon size={17} color={colors.gold500} strokeWidth={1.5} />,
      label: t('shabbat.shabbatStart'),
      value: time(fridaySunset),
    },
    {
      key: 'end',
      icon: <HavdalahStarIcon size={17} color={colors.gold500} strokeWidth={1.3} />,
      label: t('shabbat.shabbatEnd'),
      value: time(shabbat.havdalah),
    },
  ];

  return (
    <Screen>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: Math.max(insets.top + 12, spacing.safeTop) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* ============================== title ============================== */}
        <View style={styles.titleBlock}>
          <Text style={styles.title}>{t('shabbat.title')}</Text>
          <Text style={styles.subtitle}>{t('shabbat.subtitle')}</Text>
        </View>

        {/* ============================== hero card ============================== */}
        <View style={styles.heroShadow}>
          <View style={styles.heroClip}>
            {/* radial hero approximation (150% 130% at 85% 0%) */}
            <LinearGradient
              colors={gradients.heroDark}
              start={{ x: 0.85, y: 0 }}
              end={{ x: 0.15, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            {/* gold glow spot — vglow 5.5s opacity .35→.85 */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.heroGlow,
                { opacity: heroGlow.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.85] }) },
              ]}
            >
              {/* rgba(210,178,108,.22) → 0 at 66% */}
              <GlowCircle id="shabbatHeroGlow" size={240} color={gradients.ctaGold[1]} centerOpacity={0.22} edgeStop={0.66} />
            </Animated.View>
            <View style={styles.insetHighlight} />

            {/* --- top row: parsha block (right) · countdown chip (left) --- */}
            <View style={styles.heroTopRow}>
              <View style={styles.heroTexts}>
                <Text style={styles.heroDateGold}>{shabbat.fridayHebrewDate}</Text>
                <Text style={styles.heroParsha}>{shabbat.parshaHe}</Text>
                <Text style={styles.heroGregorian}>
                  {`${gregorianRange} · ${t(`cities.${location.key}`)}`}
                </Text>
              </View>
              <Animated.View
                style={[
                  styles.heroChip,
                  {
                    opacity: chipPulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.88] }),
                    transform: [{ scale: chipPulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }],
                  },
                ]}
              >
                <LinearGradient
                  colors={[rgba(colors.gold400, 0.28), rgba(colors.gold600, 0.14)]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <View style={styles.insetHighlight} />
                <Text style={styles.heroChipText}>{daysLabel(daysToShabbat)}</Text>
              </Animated.View>
            </View>

            {/* --- three translucent time cells --- */}
            <View style={styles.cellsRow}>
              {timeCells.map((cell) => (
                <View key={cell.key} style={styles.timeCell}>
                  <LinearGradient
                    colors={['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.05)']}
                    start={{ x: 0.5, y: 0 }}
                    end={{ x: 0.4, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <View style={styles.insetHighlight} />
                  {cell.icon}
                  <Text style={styles.cellLabel} numberOfLines={1}>
                    {cell.label}
                  </Text>
                  <Text style={styles.cellTime}>{cell.value}</Text>
                </View>
              ))}
            </View>

            {/* --- Rabbeinu Tam row + gold reminder link --- */}
            <View style={styles.rtRow}>
              <Text style={styles.rtText}>{`${t('shabbat.rabbeinuTam')}: ${time(rabbeinuTam)}`}</Text>
              <Pressable
                onPress={gate(() => navigation.navigate('Reminders'))}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t('reminders.title')}
                style={({ pressed }) => [styles.rtLink, pressed && { opacity: 0.7 }]}
              >
                <Text style={styles.rtLinkText}>{t('reminders.title')}</Text>
                <ArrowOutIcon size={11} color={colors.gold500} strokeWidth={1.8} />
              </Pressable>
            </View>
          </View>
        </View>

        {/* ============================== upcoming holidays ============================== */}
        {holidays.length > 0 && (
          <Animated.View style={[styles.section, rise(0)]}>
            <Text style={styles.sectionTitle}>{t('shabbat.upcoming')}</Text>
            <View style={styles.listCard}>
              <LinearGradient
                colors={gradients.card}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              {holidays.map((h, index) => {
                const id = `${h.titleHe}-${h.date.getTime()}`;
                const expanded = expandedHoliday === id;
                return (
                  <Pressable
                    key={id}
                    onPress={gate(() => setExpandedHoliday((prev) => (prev === id ? null : id)))}
                    accessibilityRole="button"
                    accessibilityLabel={h.titleHe}
                    style={({ pressed }) => [
                      styles.holidayRow,
                      index > 0 && styles.holidayRowBorder,
                      pressed && { opacity: 0.85 },
                    ]}
                  >
                    <View style={styles.holidayMain}>
                      <View style={styles.dateCell}>
                        <LinearGradient
                          colors={
                            h.isFast
                              ? [rgba(colors.gold400, 0.3), rgba(colors.gold600, 0.14)]
                              : gradients.blueTint
                          }
                          start={h.isFast ? { x: 0, y: 0 } : { x: 0.5, y: 0 }}
                          end={h.isFast ? { x: 1, y: 1 } : { x: 0.4, y: 1 }}
                          style={StyleSheet.absoluteFill}
                        />
                        <View style={h.isFast ? styles.dateCellHighlightGold : styles.dateCellHighlight} />
                        <Text style={[styles.dateCellMonth, h.isFast && styles.dateCellMonthFast]}>
                          {monthShort(h.date)}
                        </Text>
                        <Text style={[styles.dateCellDay, h.isFast && styles.dateCellDayFast]}>
                          {h.date.getDate()}
                        </Text>
                      </View>
                      <View style={styles.holidayTexts}>
                        <Text style={styles.holidayTitle} numberOfLines={1}>
                          {h.titleHe}
                        </Text>
                        <Text style={styles.holidaySubtitle} numberOfLines={1}>
                          {h.hebrewDate}
                        </Text>
                      </View>
                      <View style={styles.daysChip}>
                        <LinearGradient
                          colors={gradients.blueTint}
                          start={{ x: 0.5, y: 0 }}
                          end={{ x: 0.4, y: 1 }}
                          style={StyleSheet.absoluteFill}
                        />
                        <Text style={styles.daysChipText}>{daysLabel(h.daysAway)}</Text>
                      </View>
                    </View>

                    {/* --- gated inline expand: full gregorian date + category tag --- */}
                    <ExpandableSection expanded={expanded}>
                      <View style={styles.holidayExpanded}>
                        <View style={[styles.tagPill, h.isFast ? styles.tagPillGold : styles.tagPillBlue]}>
                          <Text style={[styles.tagPillText, h.isFast ? styles.tagPillTextGold : styles.tagPillTextBlue]}>
                            {t(holidayTagKey(h))}
                          </Text>
                        </View>
                        <Text style={styles.holidayExpandedDate} numberOfLines={1}>
                          {formatGregorianDate(h.date, language)}
                        </Text>
                      </View>
                    </ExpandableSection>
                  </Pressable>
                );
              })}
            </View>
          </Animated.View>
        )}

        {/* ============================== seasonal customs — parchment ============================== */}
        <Animated.View style={[styles.section, styles.customsSection, rise(1)]}>
          <Pressable
            onPress={gate(() => setCustomsExpanded((v) => !v))}
            accessibilityRole="button"
            accessibilityLabel={t('shabbat.customsTitle')}
            style={({ pressed }) => [styles.customsShadow, pressed && styles.pressedScale]}
          >
            <View style={styles.customsClip}>
              <LinearGradient
                colors={gradients.parchment}
                start={{ x: 0.3, y: 0 }}
                end={{ x: 0.7, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.customsTagRow}>
                <View style={[styles.tagPill, styles.tagPillGold]}>
                  <LinearGradient
                    colors={[rgba(colors.gold400, 0.35), rgba(colors.gold600, 0.18)]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <Text style={[styles.tagPillText, styles.tagPillTextGold]}>
                    {customs.tag || t('shabbat.customsTitle')}
                  </Text>
                </View>
              </View>
              <Text style={styles.customsTitle}>{customs.title}</Text>

              {/* animated line-clamp: 3-line preview ⇄ full body */}
              <ExpandableSection expanded={customsExpanded} collapsedHeight={CUSTOMS_PREVIEW_HEIGHT}>
                <Text style={styles.customsBody}>{customs.body}</Text>
                {!!customs.source && <Text style={styles.customsSource}>{customs.source}</Text>}
              </ExpandableSection>

              <View style={styles.readRow}>
                <Text style={styles.readText}>
                  {customsExpanded ? t('common.close') : t('home.readNow')}
                </Text>
                <View style={customsExpanded ? styles.chevronFlipped : undefined}>
                  <ChevronDownIcon size={13} color={colors.gold800} strokeWidth={2} />
                </View>
              </View>
            </View>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </Screen>
  );
};

export default ShabbatScreen;

/* ---------------------------------------------------------------- styles --- */

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: {
    paddingBottom: 28,
  },
  pressedScale: {
    transform: [{ scale: 0.99 }],
  },
  insetHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },

  /* ---- title ---- */
  titleBlock: {
    paddingTop: 12,
    paddingHorizontal: spacing.screenX,
  },
  title: {
    fontFamily: fonts.david,
    fontSize: 28,
    lineHeight: 37,
    color: colors.ink,
    textAlign: 'right',
  },
  subtitle: {
    fontFamily: fonts.heeboLight,
    fontSize: 13,
    color: colors.muted2,
    textAlign: 'right',
    marginTop: 2,
  },

  /* ---- hero ---- */
  heroShadow: {
    marginTop: 16,
    marginHorizontal: spacing.screenX,
    borderRadius: radii.cardLg,
    backgroundColor: colors.blue800,
    // 2o: 0 4px 10px rgba(15,42,74,.15), 0 24px 52px rgba(15,42,74,.35)
    shadowColor: colors.blue700,
    shadowOffset: { width: 0, height: 24 },
    shadowOpacity: 0.35,
    shadowRadius: 26,
    elevation: 12,
  },
  heroClip: {
    borderRadius: radii.cardLg,
    overflow: 'hidden',
    padding: 20,
  },
  heroGlow: {
    position: 'absolute',
    top: -70,
    // CSS left:-30 (physical left = logical end in RTL)
    end: -30,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroTexts: {
    gap: 2,
    flexShrink: 1,
  },
  heroDateGold: {
    fontFamily: fonts.heeboMedium,
    fontSize: 12.5,
    color: colors.gold500,
    textAlign: 'right',
  },
  heroParsha: {
    fontFamily: fonts.frank,
    fontSize: 25,
    lineHeight: 33,
    color: WARM_WHITE,
    textAlign: 'right',
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
  },
  heroGregorian: {
    fontFamily: fonts.heeboLight,
    fontSize: 12.5,
    color: rgba(WARM_WHITE, 0.6),
    textAlign: 'right',
  },
  heroChip: {
    borderWidth: 1,
    borderColor: rgba(colors.gold500, 0.35),
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 13,
    overflow: 'hidden',
    flexShrink: 0,
  },
  heroChipText: {
    fontFamily: fonts.heeboBold,
    fontSize: 12.5,
    color: colors.gold500,
  },
  cellsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  timeCell: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: 15,
    paddingVertical: 11,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 3,
    overflow: 'hidden',
  },
  cellLabel: {
    fontFamily: fonts.heebo,
    fontSize: 11,
    color: rgba(WARM_WHITE, 0.65),
  },
  cellTime: {
    fontFamily: fonts.heeboBold,
    fontSize: 16.5,
    color: WARM_WHITE,
  },
  rtRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  rtText: {
    fontFamily: fonts.heebo,
    fontSize: 12,
    color: rgba(WARM_WHITE, 0.55),
    textAlign: 'right',
  },
  rtLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  rtLinkText: {
    fontFamily: fonts.heeboSemi,
    fontSize: 12,
    color: colors.gold500,
  },

  /* ---- sections ---- */
  section: {
    paddingTop: 22,
    paddingHorizontal: spacing.screenX,
    gap: 10,
  },
  sectionTitle: {
    fontFamily: fonts.heeboBold,
    fontSize: 15.5,
    color: colors.ink,
    textAlign: 'right',
  },

  /* ---- upcoming holidays list ---- */
  listCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.card,
    backgroundColor: colors.card,
    overflow: 'hidden',
    // 2o: 0 2px 6px rgba(15,42,74,.04), 0 16px 36px rgba(15,42,74,.08)
    shadowColor: colors.blue700,
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 5,
  },
  holidayRow: {
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  holidayRowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  holidayMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  dateCell: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0,
  },
  dateCellHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.8)',
  },
  dateCellHighlightGold: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.6)',
  },
  dateCellMonth: {
    fontFamily: fonts.heeboSemi,
    fontSize: 9.5,
    color: colors.muted2,
  },
  dateCellMonthFast: {
    color: colors.gold800,
  },
  dateCellDay: {
    fontFamily: fonts.heeboXBold,
    fontSize: 16,
    lineHeight: 17,
    color: colors.blue700,
  },
  dateCellDayFast: {
    color: colors.gold800,
  },
  holidayTexts: {
    flex: 1,
    gap: 1,
  },
  holidayTitle: {
    fontFamily: fonts.heeboSemi,
    fontSize: 14.5,
    color: colors.ink,
    textAlign: 'right',
  },
  holidaySubtitle: {
    fontFamily: fonts.heebo,
    fontSize: 12,
    color: colors.muted2,
    textAlign: 'right',
  },
  daysChip: {
    borderRadius: radii.chip,
    paddingVertical: 4,
    paddingHorizontal: 10,
    overflow: 'hidden',
    flexShrink: 0,
  },
  daysChipText: {
    fontFamily: fonts.heeboSemi,
    fontSize: 11,
    color: colors.blue700,
  },
  holidayExpanded: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 10,
    // indent from the leading (right in RTL) edge: date cell 42 + gap 13
    paddingStart: 55,
  },
  holidayExpandedDate: {
    flexShrink: 1,
    fontFamily: fonts.heebo,
    fontSize: 12,
    color: colors.muted,
    textAlign: 'right',
  },

  /* ---- tag pills (holiday expand + customs) ---- */
  tagPill: {
    borderRadius: radii.chip,
    paddingVertical: 3,
    paddingHorizontal: 10,
    overflow: 'hidden',
    alignSelf: 'flex-start',
  },
  tagPillBlue: {
    backgroundColor: colors.blueTintTop,
  },
  tagPillGold: {
    backgroundColor: rgba(colors.gold400, 0.3),
  },
  tagPillText: {
    fontFamily: fonts.heeboBold,
    fontSize: 11,
  },
  tagPillTextBlue: {
    color: colors.blue700,
  },
  tagPillTextGold: {
    color: colors.gold800,
  },

  /* ---- seasonal customs parchment card ---- */
  customsSection: {
    // 2o: padding 18px 24px 0
    paddingTop: 18,
  },
  customsShadow: {
    borderRadius: radii.card,
    backgroundColor: colors.parchmentTop,
    // 2o: 0 2px 6px rgba(169,135,63,.08), 0 16px 34px rgba(169,135,63,.14)
    shadowColor: colors.gold800,
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.14,
    shadowRadius: 17,
    elevation: 5,
  },
  customsClip: {
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: rgba(colors.gold600, 0.35),
    borderTopWidth: 2.5,
    borderTopColor: colors.gold500,
    overflow: 'hidden',
    paddingVertical: 16,
    paddingHorizontal: 18,
    gap: 6,
  },
  customsTagRow: {
    flexDirection: 'row',
  },
  customsTitle: {
    fontFamily: fonts.frank,
    fontSize: 17.5,
    lineHeight: 24,
    color: colors.ink,
    textAlign: 'right',
  },
  customsBody: {
    fontFamily: fonts.heeboLight,
    fontSize: 13,
    lineHeight: 20,
    color: colors.muted,
    textAlign: 'right',
  },
  customsSource: {
    fontFamily: fonts.heebo,
    fontSize: 11.5,
    color: colors.muted2,
    textAlign: 'right',
    marginTop: 6,
  },
  readRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  readText: {
    fontFamily: fonts.heeboSemi,
    fontSize: 13,
    color: colors.gold800,
  },
  chevronFlipped: {
    transform: [{ rotate: '180deg' }],
  },
});
