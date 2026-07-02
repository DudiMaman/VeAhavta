/**
 * HomeScreen (2m) — the app centerpiece.
 *
 * Dark rounded hero header: location pill, bell (gated → Reminders) with a
 * pulsing gold notification dot, Hebrew + Gregorian date, parsha chip and a
 * translucent "הזמן הבא" card with a live pulsing countdown chip.
 * Body: horizontal day-zmanim chips (next = blue gradient, free tier),
 * recommended prayers by the current halachic window, parchment "הרגע היומי"
 * card, quick areas (prayers/tehillim/mitzvot) and the reminders row.
 * Every premium tap goes through usePremiumGate().gate — zmanim stay free.
 */
import React, { useCallback, useEffect, useMemo, useRef } from 'react';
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
import Svg, { Circle, Defs, Path, RadialGradient as SvgRadialGradient, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { MainTabsParamList, RootStackParamList } from '../../navigation/types';
import { colors, fonts, gradients, radii, shadows, spacing, rgba } from '../../constants/theme';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import {
  BellIcon,
  BookIcon,
  ChevronLeftIcon,
  MoonIcon,
  PinIcon,
  ScrollIcon,
  StarIcon,
  SunIcon,
  type IconProps,
} from '../../components/icons';
import { useDayStamp, useDayZmanim, useHebrewToday, useLocation, useShabbatInfo } from '../../hooks/useZmanim';
import { usePremiumGate } from '../../hooks/usePremiumGate';
import { useSettingsStore } from '../../stores/settingsStore';
import {
  formatTime,
  getCurrentPrayerWindow,
  getDayZmanim,
  type PrayerWindow,
  type ZmanKey,
} from '../../services/zmanim';
import { formatGregorianDate, getDailyTehillimPortion } from '../../services/hebcal';
import { getPrayer } from '../../content/prayers';
import { hebrewChapterName } from '../../content/tehillim';
import { getDailyItem } from '../../content/dailyContent';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabsParamList, 'Home'>,
  NativeStackScreenProps<RootStackParamList>
>;

/* ------------------------------------------------------------- palette --- */

/** rgba() from a #RRGGBB theme hex — keeps color sources in theme.ts */

/** Warm on-dark text tone — exact value from design 2m (#FAF8F4); not yet a theme token */
const WARM_WHITE = '#FAF8F4';
/** Row-card trailing chevron gray — exact value from design 2m (#B7BCC7); not yet a theme token */
const CHEVRON_GRAY = '#B7BCC7';

/* ------------------------------------------------- local decorative bits --- */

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
      <SvgRadialGradient id={id} cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor={color} stopOpacity={centerOpacity} />
        <Stop offset={String(edgeStop)} stopColor={color} stopOpacity={0} />
        <Stop offset="1" stopColor={color} stopOpacity={0} />
      </SvgRadialGradient>
    </Defs>
    <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
  </Svg>
);

/** Sunset (mincha) icon — local, exact path from design 2m */
const SunsetIcon = ({ size = 19, color = colors.gold600, strokeWidth = 1.7 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M4 16.5h16M8.2 16.5a3.8 3.8 0 0 1 7.6 0"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <Path
      d="M12 8.5v2M6 10.5l1.4 1.4M18 10.5l-1.4 1.4"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  </Svg>
);

/* --------------------------------------------------------------- config --- */

const WINDOW_META: Record<
  PrayerWindow,
  { prayerId: string; titleKey: string; zmanKey: ZmanKey; Icon: (p: IconProps) => React.JSX.Element }
> = {
  shacharit: { prayerId: 'shacharit', titleKey: 'prayers.shacharit', zmanKey: 'sunrise', Icon: SunIcon },
  mincha: { prayerId: 'mincha', titleKey: 'prayers.mincha', zmanKey: 'minchaGedola', Icon: SunsetIcon },
  arvit: { prayerId: 'arvit', titleKey: 'prayers.arvit', zmanKey: 'tzeit', Icon: MoonIcon },
};

const RISE_SECTIONS = 5;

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

/* ---------------------------------------------------------------- screen --- */

const HomeScreen = ({ navigation }: Props) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { gate } = usePremiumGate();

  const location = useLocation();
  const day = useDayZmanim();
  const hebrewToday = useHebrewToday();
  const shabbat = useShabbatInfo();
  const language = useSettingsStore((s) => s.language);
  const masterReminders = useSettingsStore((s) => s.masterRemindersEnabled);
  const reminders = useSettingsStore((s) => s.reminders);

  // Keyed on the day stamp so an app left open across midnight rolls over.
  const dayStamp = useDayStamp();
  /* eslint-disable react-hooks/exhaustive-deps -- dayStamp stands in for "today" */
  const today = useMemo(() => new Date(), [dayStamp]);
  const dailyItem = useMemo(() => getDailyItem(new Date()), [dayStamp]);
  const tehillimPortion = useMemo(() => getDailyTehillimPortion(new Date()), [dayStamp]);
  /* eslint-enable react-hooks/exhaustive-deps */

  /* --- next zman (falls back to tomorrow's first zman after tzeit) --- */
  const tomorrowFirst = useMemo(() => {
    if (day.next) return null;
    const d = new Date();
    d.setDate(d.getDate() + 1);
    const list = getDayZmanim(location, d).zmanim;
    return list.length > 0 ? list[0] : null;
  }, [day.next, location]);

  const next = day.next ?? tomorrowFirst;
  const minutesToNext =
    day.minutesToNext ??
    (tomorrowFirst ? Math.max(0, Math.round((tomorrowFirst.date.getTime() - Date.now()) / 60000)) : null);

  const countdown =
    minutesToNext == null
      ? null
      : minutesToNext >= 90
        ? t('common.inHours', { count: Math.round(minutesToNext / 60) })
        : t('common.inMinutes', { count: minutesToNext });

  /* --- parsha chip — hebcal already prefixes "פרשת", avoid doubling it --- */
  const parashaName = useMemo(() => shabbat.parshaHe.replace(/^פרשת\s+/u, ''), [shabbat.parshaHe]);

  /* --- recommended prayers by the current halachic window --- */
  // Derived from the zmanim already computed by useDayZmanim (no second
  // ComplexZmanimCalendar construction); re-evaluates as the hook ticks.
  const windowNow: PrayerWindow = useMemo(() => {
    const at = (key: ZmanKey) => day.zmanim.find((z) => z.key === key)?.date.getTime() ?? null;
    const minchaGedola = at('minchaGedola');
    const sunset = at('sunset');
    const now = Date.now();
    if (minchaGedola !== null && sunset !== null) {
      if (now < minchaGedola) return 'shacharit';
      if (now < sunset) return 'mincha';
      return 'arvit';
    }
    return getCurrentPrayerWindow(location);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day.zmanim, day.minutesToNext, location]);

  const zmanTime = useCallback(
    (key: ZmanKey) => {
      const z = day.zmanim.find((x) => x.key === key);
      return z ? formatTime(z.date, location.timezone) : undefined;
    },
    [day.zmanim, location.timezone]
  );

  const activeReminders = masterReminders
    ? Object.values(reminders).filter((r) => r.enabled).length
    : 0;

  /* --- infinite animations (spec: vdrift 10/13s, vpulse 2.5/3.5s, vglow 5s) --- */
  const drift1 = useLoopValue(10000);
  const drift2 = useLoopValue(13000, 1000);
  const dotPulse = useLoopValue(2500);
  const chipPulse = useLoopValue(3500);
  const parchGlow = useLoopValue(5000);

  /* --- one-shot staggered section rise (spec: vrise .6s, 0.1s steps) --- */
  const rises = useRef(
    Array.from({ length: RISE_SECTIONS }, () => new Animated.Value(0))
  ).current;

  useEffect(() => {
    Animated.parallel(
      rises.map((v, i) =>
        Animated.timing(v, {
          toValue: 1,
          duration: 600,
          delay: 100 + i * 100,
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

  const pulseStyle = (v: Animated.Value) => ({
    opacity: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.88] }),
    transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }],
  });

  /* -------------------------------------------------------------- actions --- */

  const goZmanim = useCallback(() => navigation.navigate('Zmanim'), [navigation]);

  const meta = WINDOW_META[windowNow];
  const shemaId = windowNow === 'arvit' ? 'bedtime-shema' : 'shema';
  const [tehillimFrom, tehillimTo] = tehillimPortion.chapters;

  const recommended: {
    key: string;
    icon: React.ReactNode;
    goldBadge?: boolean;
    title: string;
    subtitle?: string;
    time?: string;
    onPress: () => void;
  }[] = [
    {
      key: meta.prayerId,
      icon: <meta.Icon size={19} color={colors.gold600} strokeWidth={1.7} />,
      goldBadge: true,
      title: t(meta.titleKey),
      subtitle: getPrayer(meta.prayerId)?.subtitleHe ?? t('prayers.recommended'),
      time: zmanTime(meta.zmanKey),
      onPress: gate(() => navigation.navigate('PrayerReader', { prayerId: meta.prayerId })),
    },
    {
      key: shemaId,
      icon: <BookIcon size={19} color={colors.blue700} strokeWidth={1.6} />,
      title: t(windowNow === 'arvit' ? 'prayers.bedtimeShema' : 'prayers.shema'),
      subtitle: getPrayer(shemaId)?.subtitleHe,
      // Kriyat Shema ('shema') is the free prayer — only gate premium ones.
      onPress: getPrayer(shemaId)?.premium
        ? gate(() => navigation.navigate('PrayerReader', { prayerId: shemaId }))
        : () => navigation.navigate('PrayerReader', { prayerId: shemaId }),
    },
    {
      key: 'tehillim-daily',
      icon: <StarIcon size={19} color={colors.blue700} strokeWidth={1.5} />,
      title: t('content.dailyTehilim'),
      subtitle:
        tehillimFrom === tehillimTo
          ? t('tehilim.chapterN', { name: hebrewChapterName(tehillimFrom) })
          : t('content.chaptersRange', {
              from: hebrewChapterName(tehillimFrom),
              to: hebrewChapterName(tehillimTo),
            }),
      onPress: gate(() => navigation.navigate('Tehillim')),
    },
  ];

  const quickAreas = [
    {
      key: 'prayers',
      label: t('prayers.title'),
      icon: <BookIcon size={20} color={colors.gold600} strokeWidth={1.6} />,
      onPress: gate(() => navigation.navigate('Prayers')),
    },
    {
      key: 'tehillim',
      label: t('tehilim.title'),
      icon: <StarIcon size={20} color={colors.gold600} strokeWidth={1.5} />,
      onPress: gate(() => navigation.navigate('Tehillim')),
    },
    {
      key: 'mitzvot',
      label: t('mitzvot.title'),
      icon: <ScrollIcon size={20} color={colors.gold600} strokeWidth={1.6} />,
      onPress: gate(() => navigation.navigate('Mitzvot')),
    },
  ];

  /* --------------------------------------------------------------- render --- */

  return (
    <Screen>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ============================== dark hero header ============================== */}
        <View style={styles.headerShadow}>
          <View
            style={[
              styles.headerClip,
              { paddingTop: Math.max(insets.top + 12, spacing.safeTop) },
            ]}
          >
            {/* radial hero approximation (140% 120% at 80% 0%) */}
            <LinearGradient
              colors={gradients.heroDark}
              start={{ x: 0.85, y: 0 }}
              end={{ x: 0.15, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            {/* drifting glow spots (vdrift 10s / 13s reverse) */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.glowGold,
                {
                  transform: [
                    { translateX: drift1.interpolate({ inputRange: [0, 1], outputRange: [0, 12] }) },
                    { translateY: drift1.interpolate({ inputRange: [0, 1], outputRange: [0, 9] }) },
                  ],
                },
              ]}
            >
              {/* rgba(210,178,108,.2) → 0 at 66% */}
              <GlowCircle id="homeGlowGold" size={300} color={gradients.ctaGold[1]} centerOpacity={0.2} edgeStop={0.66} />
            </Animated.View>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.glowBlue,
                {
                  transform: [
                    { translateX: drift2.interpolate({ inputRange: [0, 1], outputRange: [0, -12] }) },
                    { translateY: drift2.interpolate({ inputRange: [0, 1], outputRange: [0, -9] }) },
                  ],
                },
              ]}
            >
              {/* rgba(34,73,122,.55) → 0 at 70% */}
              <GlowCircle id="homeGlowBlue" size={220} color={colors.blue500b} centerOpacity={0.55} edgeStop={0.7} />
            </Animated.View>

            {/* --- top row: location pill (right) · brand + bell (left) --- */}
            <View style={styles.topRow}>
              <View style={styles.locationPill}>
                <View style={styles.insetHighlight} />
                <PinIcon size={13} color={colors.gold500} strokeWidth={1.8} />
                <Text style={styles.locationText}>{t(`cities.${location.key}`)}</Text>
              </View>
              <View style={styles.brandCluster}>
                <Text style={styles.brandText}>{t('common.appName')}</Text>
                <Pressable
                  onPress={gate(() => navigation.navigate('Reminders'))}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={t('reminders.title')}
                  style={({ pressed }) => [styles.bellButton, pressed && { opacity: 0.75 }]}
                >
                  <View style={styles.insetHighlight} />
                  <BellIcon size={17} color="rgba(255,255,255,0.85)" strokeWidth={1.6} />
                  <Animated.View style={[styles.bellDot, pulseStyle(dotPulse)]} />
                </Pressable>
              </View>
            </View>

            {/* --- date block + parsha chip --- */}
            <View style={styles.dateBlock}>
              <Text style={styles.hebrewDate}>{hebrewToday.hebrew}</Text>
              <Text style={styles.gregorianDate}>{formatGregorianDate(today, language)}</Text>
              <View style={styles.parashaChip}>
                <LinearGradient
                  colors={[rgba(colors.gold400, 0.24), rgba(colors.gold600, 0.12)]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <BookIcon size={12} color={colors.gold500} strokeWidth={1.6} />
                <Text style={styles.parashaText}>{t('home.parashaChip', { parasha: parashaName })}</Text>
              </View>
            </View>

            {/* --- "הזמן הבא" translucent card --- */}
            <View style={styles.nextCard}>
              <LinearGradient
                colors={['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.05)']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.4, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.insetHighlightStrong} />
              <View style={styles.nextTexts}>
                <Text style={styles.nextLabel}>{t('home.nextZman')}</Text>
                <Text style={styles.nextValue}>
                  {next ? `${t(`zmanim.${next.key}`)} · ${formatTime(next.date, location.timezone)}` : '—'}
                </Text>
              </View>
              {countdown != null && (
                <Animated.View style={[styles.countChip, pulseStyle(chipPulse)]}>
                  <LinearGradient
                    colors={[rgba(colors.gold400, 0.3), rgba(colors.gold600, 0.16)]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <View style={styles.insetHighlightGold} />
                  <Text style={styles.countChipText}>{countdown}</Text>
                </Animated.View>
              )}
            </View>
          </View>
        </View>

        {/* ============================== day zmanim chips (free) ============================== */}
        <Animated.View style={[styles.chipsSection, rise(0)]}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>{t('home.dayTimes')}</Text>
            <Pressable onPress={goZmanim} hitSlop={8} accessibilityRole="button">
              <Text style={styles.seeAllText}>{t('common.seeAll')}</Text>
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {day.zmanim.map((z) => {
              const isNext = day.next?.key === z.key;
              return (
                <Pressable
                  key={z.key}
                  onPress={goZmanim}
                  style={[styles.zmanChip, isNext ? styles.zmanChipNext : styles.zmanChipLight]}
                >
                  {isNext ? (
                    <>
                      <LinearGradient
                        colors={gradients.primaryButton}
                        start={{ x: 0.9, y: 0 }}
                        end={{ x: 0.1, y: 1 }}
                        style={[StyleSheet.absoluteFill, { borderRadius: 14 }]}
                      />
                      <View style={styles.insetHighlightStrong} />
                    </>
                  ) : (
                    <LinearGradient
                      colors={gradients.card}
                      start={{ x: 0.5, y: 0 }}
                      end={{ x: 0.5, y: 1 }}
                      style={[StyleSheet.absoluteFill, { borderRadius: 13 }]}
                    />
                  )}
                  <Text style={isNext ? styles.zmanChipLabelNext : styles.zmanChipLabel}>
                    {t(`zmanim.${z.key}`)}
                  </Text>
                  <Text style={isNext ? styles.zmanChipTimeNext : styles.zmanChipTime}>
                    {formatTime(z.date, location.timezone)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </Animated.View>

        {/* ============================== recommended prayers (premium) ============================== */}
        <Animated.View style={[styles.section, rise(1)]}>
          <Text style={styles.sectionTitle}>{t('home.recommendedPrayers')}</Text>
          {recommended.map((item) => (
            <Pressable
              key={item.key}
              onPress={item.onPress}
              accessibilityRole="button"
              style={({ pressed }) => [styles.rowCard, pressed && styles.pressedScale]}
            >
              <LinearGradient
                colors={gradients.card}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={[StyleSheet.absoluteFill, { borderRadius: 15 }]}
              />
              <View style={styles.rowBadge}>
                <LinearGradient
                  colors={
                    item.goldBadge
                      ? [rgba(colors.gold400, 0.3), rgba(colors.gold600, 0.14)]
                      : gradients.blueTint
                  }
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.4, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                {item.icon}
              </View>
              <View style={styles.rowTexts}>
                <Text style={styles.rowTitle}>{item.title}</Text>
                {!!item.subtitle && <Text style={styles.rowSubtitle}>{item.subtitle}</Text>}
              </View>
              {item.time != null && <Text style={styles.rowTime}>{item.time}</Text>}
              <ChevronLeftIcon size={15} color={CHEVRON_GRAY} strokeWidth={2} />
            </Pressable>
          ))}
        </Animated.View>

        {/* ============================== daily moment — parchment (premium) ============================== */}
        <Animated.View style={[styles.section, rise(2)]}>
          <Pressable
            // The DailyContent tab itself is reachable ungated (free teaser +
            // lock CTA live inside the screen) — same behavior as the tab bar.
            onPress={() => navigation.navigate('DailyContent')}
            accessibilityRole="button"
            style={({ pressed }) => [pressed && styles.pressedScale]}
          >
            <Card variant="parchment" style={styles.parchmentCard} contentStyle={styles.parchmentContent}>
              <View style={styles.parchGlowWrap} pointerEvents="none">
                <Animated.View
                  style={{ opacity: parchGlow.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.85] }) }}
                >
                  {/* rgba(210,178,108,.22) → 0 at 70% */}
                  <GlowCircle id="homeParchGlow" size={140} color={gradients.ctaGold[1]} centerOpacity={0.22} edgeStop={0.7} />
                </Animated.View>
              </View>
              <View style={styles.tagRow}>
                <View style={styles.tagPill}>
                  <LinearGradient
                    colors={[rgba(colors.gold400, 0.35), rgba(colors.gold600, 0.18)]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <Text style={styles.tagText}>{dailyItem.tag}</Text>
                </View>
              </View>
              <Text style={styles.parchTitle}>{dailyItem.title}</Text>
              <Text style={styles.parchPreview} numberOfLines={2}>
                {dailyItem.body}
              </Text>
              <View style={styles.readRow}>
                <Text style={styles.readText}>{t('home.readNow')}</Text>
                <ChevronLeftIcon size={13} color={colors.gold800} strokeWidth={2} />
              </View>
            </Card>
          </Pressable>
        </Animated.View>

        {/* ============================== quick areas (premium) ============================== */}
        <Animated.View style={[styles.section, rise(3)]}>
          <View style={styles.quickRow}>
            {quickAreas.map((q) => (
              <Pressable
                key={q.key}
                onPress={q.onPress}
                accessibilityRole="button"
                style={({ pressed }) => [styles.quickCard, pressed && styles.pressedScale]}
              >
                <LinearGradient
                  colors={gradients.card}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 1 }}
                  style={[StyleSheet.absoluteFill, { borderRadius: 15 }]}
                />
                {q.icon}
                <Text style={styles.quickLabel} numberOfLines={1}>
                  {q.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </Animated.View>

        {/* ============================== my reminders (premium) ============================== */}
        <Animated.View style={[styles.section, rise(4)]}>
          <Text style={styles.sectionTitle}>{t('home.myReminders')}</Text>
          <Pressable
            onPress={gate(() => navigation.navigate('Reminders'))}
            accessibilityRole="button"
            style={({ pressed }) => [styles.rowCard, pressed && styles.pressedScale]}
          >
            <LinearGradient
              colors={gradients.card}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={[StyleSheet.absoluteFill, { borderRadius: 15 }]}
            />
            <View style={styles.rowBadge}>
              <LinearGradient
                colors={gradients.blueTint}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.4, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <BellIcon size={18} color={colors.blue700} strokeWidth={1.6} />
            </View>
            <View style={styles.rowTexts}>
              <Text style={styles.rowTitle}>{t('home.myReminders')}</Text>
              <Text style={styles.rowSubtitle}>
                {t('home.activeReminders', { count: activeReminders })}
              </Text>
            </View>
            <ChevronLeftIcon size={15} color={CHEVRON_GRAY} strokeWidth={2} />
          </Pressable>
        </Animated.View>
      </ScrollView>
    </Screen>
  );
};

export default HomeScreen;

/* ---------------------------------------------------------------- styles --- */

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: {
    paddingBottom: 28,
    gap: 18,
  },
  pressedScale: {
    transform: [{ scale: 0.99 }],
  },

  /* ---- header ---- */
  headerShadow: {
    backgroundColor: colors.blue800,
    borderBottomLeftRadius: radii.headerBottom,
    borderBottomRightRadius: radii.headerBottom,
    // 2m: 0 4px 10px rgba(15,42,74,.12), 0 22px 48px rgba(15,42,74,.28)
    shadowColor: colors.blue700,
    shadowOffset: { width: 0, height: 22 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
    elevation: 12,
  },
  headerClip: {
    borderBottomLeftRadius: radii.headerBottom,
    borderBottomRightRadius: radii.headerBottom,
    overflow: 'hidden',
    paddingHorizontal: spacing.screenX,
    paddingBottom: 20,
  },
  glowGold: {
    position: 'absolute',
    top: -90,
    // CSS left:-40 (physical left = logical end in RTL)
    end: -40,
  },
  glowBlue: {
    position: 'absolute',
    bottom: -60,
    // CSS right:-60 (physical right = logical start in RTL)
    start: -60,
  },
  insetHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  insetHighlightStrong: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: radii.chip,
    paddingVertical: 6,
    paddingHorizontal: 13,
    overflow: 'hidden',
  },
  locationText: {
    fontFamily: fonts.heeboMedium,
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.9)',
  },
  brandCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandText: {
    fontFamily: fonts.david,
    fontSize: 16,
    color: rgba(WARM_WHITE, 0.85),
  },
  bellButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  bellDot: {
    position: 'absolute',
    top: 7,
    // CSS left:8 (physical left = logical end in RTL)
    end: 8,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.gold500,
    borderWidth: 1.5,
    borderColor: colors.blue700,
  },
  dateBlock: {
    marginTop: 16,
  },
  hebrewDate: {
    fontFamily: fonts.frank,
    fontSize: 27,
    lineHeight: 35,
    color: WARM_WHITE,
    textAlign: 'right',
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
  },
  gregorianDate: {
    fontFamily: fonts.heeboLight,
    fontSize: 13,
    color: rgba(WARM_WHITE, 0.65),
    textAlign: 'right',
    marginTop: 2,
  },
  parashaChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: rgba(colors.gold500, 0.35),
    borderRadius: radii.chip,
    paddingVertical: 4,
    paddingHorizontal: 12,
    marginTop: 10,
    overflow: 'hidden',
  },
  parashaText: {
    fontFamily: fonts.heeboSemi,
    fontSize: 12,
    color: colors.gold500,
  },
  nextCard: {
    marginTop: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: radii.card,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
    // 2m: 0 12px 28px rgba(0,0,0,.18)
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 6,
  },
  nextTexts: {
    gap: 2,
    flexShrink: 1,
  },
  nextLabel: {
    fontFamily: fonts.heeboMedium,
    fontSize: 12,
    color: rgba(WARM_WHITE, 0.6),
    textAlign: 'right',
  },
  nextValue: {
    fontFamily: fonts.heeboBold,
    fontSize: 19,
    color: WARM_WHITE,
    textAlign: 'right',
  },
  countChip: {
    borderRadius: 12,
    paddingVertical: 7,
    paddingHorizontal: 13,
    overflow: 'hidden',
  },
  countChipText: {
    fontFamily: fonts.heeboBold,
    fontSize: 13,
    color: colors.gold500,
  },
  insetHighlightGold: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },

  /* ---- sections ---- */
  section: {
    paddingHorizontal: spacing.screenX,
    gap: 10,
  },
  chipsSection: {
    gap: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screenX,
  },
  sectionTitle: {
    fontFamily: fonts.heeboBold,
    fontSize: 15.5,
    color: colors.ink,
    textAlign: 'right',
  },
  seeAllText: {
    fontFamily: fonts.heeboMedium,
    fontSize: 12.5,
    color: colors.gold800,
  },

  /* ---- zmanim chips ---- */
  chipsRow: {
    gap: 9,
    paddingHorizontal: spacing.screenX,
  },
  zmanChip: {
    flexShrink: 0,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 13,
    alignItems: 'center',
    gap: 2,
    minWidth: 74,
  },
  zmanChipLight: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    // 2m: 0 1px 3px rgba(15,42,74,.04), 0 8px 18px rgba(15,42,74,.06)
    shadowColor: colors.blue700,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 9,
    elevation: 2,
  },
  zmanChipNext: {
    backgroundColor: colors.blue700,
    overflow: 'hidden',
    // 2m: 0 3px 8px rgba(15,42,74,.18), 0 12px 26px rgba(15,42,74,.3)
    shadowColor: colors.blue700,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 13,
    elevation: 6,
  },
  zmanChipLabel: {
    fontFamily: fonts.heebo,
    fontSize: 11,
    color: colors.muted2,
  },
  zmanChipLabelNext: {
    fontFamily: fonts.heebo,
    fontSize: 11,
    color: 'rgba(255,255,255,0.65)',
  },
  zmanChipTime: {
    fontFamily: fonts.heeboBold,
    fontSize: 15.5,
    color: colors.ink,
  },
  zmanChipTimeNext: {
    fontFamily: fonts.heeboBold,
    fontSize: 15.5,
    color: colors.white,
  },

  /* ---- row cards (recommended / reminders) ---- */
  rowCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.card,
    paddingVertical: 13,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...shadows.card,
  },
  rowBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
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
  rowSubtitle: {
    fontFamily: fonts.heebo,
    fontSize: 12,
    color: colors.muted2,
    textAlign: 'right',
  },
  rowTime: {
    fontFamily: fonts.heeboBold,
    fontSize: 16,
    color: colors.ink,
  },

  /* ---- parchment daily moment ---- */
  parchmentCard: {
    borderColor: rgba(colors.gold600, 0.35),
    borderTopWidth: 2.5,
    borderTopColor: colors.gold500,
    // 2m: 0 2px 6px rgba(169,135,63,.08), 0 16px 34px rgba(169,135,63,.14)
    shadowColor: colors.gold800,
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.14,
    shadowRadius: 17,
    elevation: 5,
  },
  parchmentContent: {
    paddingVertical: 16,
    paddingHorizontal: 18,
    gap: 7,
  },
  parchGlowWrap: {
    position: 'absolute',
    top: -56,
    // CSS left:-40 relative to the card (content is inset by its padding)
    end: -58,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tagPill: {
    borderRadius: radii.chip,
    paddingVertical: 3,
    paddingHorizontal: 10,
    overflow: 'hidden',
  },
  tagText: {
    fontFamily: fonts.heeboBold,
    fontSize: 11,
    color: colors.gold800,
  },
  parchTitle: {
    fontFamily: fonts.frank,
    fontSize: 18,
    lineHeight: 24,
    color: colors.ink,
    textAlign: 'right',
  },
  parchPreview: {
    fontFamily: fonts.heebo,
    fontSize: 13.5,
    lineHeight: 21,
    color: colors.body,
    textAlign: 'right',
  },
  readRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  readText: {
    fontFamily: fonts.heeboSemi,
    fontSize: 13,
    color: colors.gold800,
  },

  /* ---- quick areas ---- */
  quickRow: {
    flexDirection: 'row',
    gap: 10,
  },
  quickCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.card,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 6,
    // 2m compact card: 0 1px 3px rgba(15,42,74,.04), 0 10px 22px rgba(15,42,74,.07)
    ...shadows.card,
  },
  quickLabel: {
    fontFamily: fonts.heeboSemi,
    fontSize: 12.5,
    color: colors.ink,
  },
});
