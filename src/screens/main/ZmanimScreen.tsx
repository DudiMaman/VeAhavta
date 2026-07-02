/**
 * ZmanimScreen (2n) — זמני היום. Free-tier screen (no paywall gating).
 * Fixed header: title + location pill (→ Location) + Hebrew/Gregorian date;
 * warm segmented control (today / tomorrow / this week); scrolling list card:
 * past rows dimmed 45%, the NEXT zman highlighted with a blue tint, a 3px gold
 * bar on the start (right) edge, a pulsing gold dot and a countdown chip.
 * Week view: compact 7-day card with sunrise / sunset / tzeit columns.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { MainTabsParamList, RootStackParamList } from '../../navigation/types';
import { colors, fonts, gradients, radii, spacing } from '../../constants/theme';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import { BookIcon, ClockIcon, MoonIcon, PinIcon, StarIcon } from '../../components/icons';
import { useDayZmanim, useHebrewToday, useLocation } from '../../hooks/useZmanim';
import { formatTime, getZmanimForDate, type Zman, type ZmanKey } from '../../services/zmanim';
import { formatGregorianDate } from '../../services/hebcal';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabsParamList, 'Zmanim'>,
  NativeStackScreenProps<RootStackParamList>
>;

/* ------------------------------------------------------------- palette --- */

/** rgba() from a #RRGGBB theme hex — keeps color sources in theme.ts */
const rgba = (hex: string, alpha: number) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
};

// Exact 2n value not covered by theme tokens:
const SEGMENT_TRACK = '#EDE8DC'; // segmented-control warm track background

/* --------------------------------------------------------- local icons --- */
// Exact stroke paths from 2n rows (dawn / sunrise / sunset / 4-ray noon sun).

interface LocalIconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
}

/** עלות השחר / משיכיר — sun below the horizon, rays upward (2n row 1) */
const DawnIcon = ({ size = 18, color = colors.muted2, strokeWidth = 1.6 }: LocalIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M4 17h16M12 13a4 4 0 0 1 4 4H8a4 4 0 0 1 4-4z"
      fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round"
    />
    <Path d="M12 5v3M5.5 8.5L7 10M18.5 8.5L17 10" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

/** הנץ החמה — half sun rising over the horizon (2n row 2) */
const SunriseIcon = ({ size = 18, color = colors.muted2, strokeWidth = 1.6 }: LocalIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M4 16.5h16M8.2 16.5a3.8 3.8 0 0 1 7.6 0"
      fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round"
    />
    <Path d="M12 8.5v2M6 10.5l1.4 1.4M18 10.5l-1.4 1.4" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

/** שקיעה — half sun with a ground line below (2n sunset row) */
const SunsetIcon = ({ size = 18, color = colors.muted2, strokeWidth = 1.6 }: LocalIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M4 16.5h16M8.2 16.5a3.8 3.8 0 0 1 7.6 0"
      fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round"
    />
    <Path d="M6 19.5h12" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

/** חצות היום — sun disc with 4 rays (2n chatzot row) */
const NoonSunIcon = ({ size = 18, color = colors.muted2, strokeWidth = 1.6 }: LocalIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx="12" cy="12" r="4.4" fill="none" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M12 2.5v2.8M12 18.7v2.8M2.5 12h2.8M18.7 12h2.8" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

/** Per-zman icon (sun / moon / clock family per the design) */
const ZmanIcon = ({ zman, color, strokeWidth }: { zman: ZmanKey; color: string; strokeWidth: number }) => {
  switch (zman) {
    case 'alot':
    case 'misheyakir':
      return <DawnIcon size={18} color={color} strokeWidth={strokeWidth} />;
    case 'sunrise':
      return <SunriseIcon size={18} color={color} strokeWidth={strokeWidth} />;
    case 'sofShma':
      return <BookIcon size={18} color={color} strokeWidth={1.5} />;
    case 'chatzot':
      return <NoonSunIcon size={18} color={color} strokeWidth={strokeWidth} />;
    case 'sunset':
      return <SunsetIcon size={18} color={color} strokeWidth={strokeWidth} />;
    case 'tzeit':
      return <StarIcon size={18} color={color} strokeWidth={1.4} />;
    case 'tzeitRT':
      return <MoonIcon size={18} color={color} strokeWidth={1.4} />;
    default:
      // sofTfila, minchaGedola, minchaKetana, plag
      return <ClockIcon size={18} color={color} strokeWidth={strokeWidth} />;
  }
};

/* ------------------------------------------------------- micro pieces --- */

/** Dotted leader between the zman name and its time */
const DottedLeader = () => (
  <View style={styles.leader} pointerEvents="none">
    <Svg width="100%" height={2}>
      <Line
        x1="1" y1="1" x2="100%" y2="1"
        stroke={colors.border} strokeWidth={1.6} strokeDasharray="0.1 5" strokeLinecap="round"
      />
    </Svg>
  </View>
);

/** One-shot rise-in (vrise: translateY 16 → 0 + fade, staggered ~40ms) */
const RiseIn = ({ index, children }: { index: number; children: React.ReactNode }) => {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 450,
      delay: index * 40,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [v, index]);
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

/** Pulsing gold dot in the NEXT row (vpulse 2s: scale 1→1.05, opacity 1→.88) */
const PulsingDot = () => {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <Animated.View
      style={[
        styles.pulseDot,
        {
          opacity: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.88] }),
          transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }],
        },
      ]}
    />
  );
};

/* ---------------------------------------------------------------- screen --- */

type Segment = 'today' | 'tomorrow' | 'week';

const SEGMENTS: { key: Segment; labelKey: string }[] = [
  { key: 'today', labelKey: 'common.today' },
  { key: 'tomorrow', labelKey: 'common.tomorrow' },
  { key: 'week', labelKey: 'common.thisWeek' },
];

interface WeekDay {
  date: Date;
  sunrise: Date | null;
  sunset: Date | null;
  tzeit: Date | null;
}

const ZmanimScreen = ({ navigation }: Props) => {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const location = useLocation();
  const hebrewDate = useHebrewToday();
  const today = useDayZmanim(); // live: refreshes next-zman countdown every 30s
  const [segment, setSegment] = useState<Segment>('today');

  const dayStamp = new Date().toDateString(); // rolls the memos over at midnight

  /* ---- tomorrow: plain list (no past-dimming, no "next") ---- */
  const tomorrowZmanim = useMemo<Zman[]>(() => {
    if (segment !== 'tomorrow') return [];
    const b = new Date();
    return getZmanimForDate(location, new Date(b.getFullYear(), b.getMonth(), b.getDate() + 1, 12, 0, 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [segment, location, dayStamp]);

  /* ---- week: next 7 days, sunrise / sunset / tzeit ---- */
  const weekDays = useMemo<WeekDay[]>(() => {
    if (segment !== 'week') return [];
    const b = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(b.getFullYear(), b.getMonth(), b.getDate() + i, 12, 0, 0);
      const list = getZmanimForDate(location, d);
      const pick = (k: ZmanKey) => list.find((z) => z.key === k)?.date ?? null;
      return { date: d, sunrise: pick('sunrise'), sunset: pick('sunset'), tzeit: pick('tzeit') };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [segment, location, dayStamp]);

  /* ---- Intl formatters (weekday via he-IL for Hebrew) ---- */
  const { weekdayFmt, weekDateFmt } = useMemo(() => {
    const locale = i18n.language === 'he' ? 'he-IL' : i18n.language;
    try {
      return {
        weekdayFmt: new Intl.DateTimeFormat(locale, { weekday: 'long' }),
        weekDateFmt: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' }),
      };
    } catch {
      return { weekdayFmt: null, weekDateFmt: null };
    }
  }, [i18n.language]);

  const nextIndex = today.next ? today.zmanim.findIndex((z) => z.key === today.next?.key) : today.zmanim.length;

  const countdown =
    today.minutesToNext === null
      ? ''
      : today.minutesToNext >= 60
        ? t('common.inHours', { count: Math.round(today.minutesToNext / 60) })
        : t('common.inMinutes', { count: today.minutesToNext });

  const onSegment = (s: Segment) => {
    if (s === segment) return;
    Haptics.selectionAsync();
    setSegment(s);
  };

  /* ------------------------------------------------------------ renderers --- */

  const renderZmanRow = (z: Zman, idx: number, isNext: boolean, isPast: boolean) => {
    if (isNext) {
      return (
        <View style={[styles.rowNext, idx > 0 && styles.rowBorder]}>
          <LinearGradient
            colors={gradients.blueTint}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.nextTopHighlight} />
          <View style={styles.nextBar} />
          <ZmanIcon zman={z.key} color={colors.blue700} strokeWidth={1.7} />
          <View style={styles.nextInfo}>
            <Text style={styles.nextName}>{t(`zmanim.${z.key}`)}</Text>
            <View style={styles.nextChipRow}>
              <PulsingDot />
              <Text style={styles.nextChipText}>
                {t('home.nextZman')} · {countdown}
              </Text>
            </View>
          </View>
          <Text style={styles.nextTime}>{formatTime(z.date, location.timezone)}</Text>
        </View>
      );
    }
    return (
      <View style={[styles.row, idx > 0 && styles.rowBorder, isPast && styles.rowPast]}>
        <ZmanIcon zman={z.key} color={colors.muted2} strokeWidth={1.6} />
        <Text style={styles.rowName} numberOfLines={1}>
          {t(`zmanim.${z.key}`)}
        </Text>
        <DottedLeader />
        <Text style={styles.rowTime}>{formatTime(z.date, location.timezone)}</Text>
      </View>
    );
  };

  const renderDayList = (list: Zman[], withStates: boolean) => (
    <Card radius={20} emphasized contentStyle={styles.listContent}>
      {list.map((z, idx) => {
        const isNext = withStates && idx === nextIndex;
        const isPast = withStates && idx < nextIndex;
        return (
          <RiseIn key={z.key} index={idx}>
            {renderZmanRow(z, idx, isNext, isPast)}
          </RiseIn>
        );
      })}
    </Card>
  );

  const renderWeek = () => (
    <Card radius={20} emphasized contentStyle={styles.listContent}>
      <View style={styles.weekHeader}>
        <View style={styles.weekDayCell} />
        <Text style={styles.weekColLabel} numberOfLines={1}>{t('zmanim.sunrise')}</Text>
        <Text style={styles.weekColLabel} numberOfLines={1}>{t('zmanim.sunset')}</Text>
        <Text style={styles.weekColLabel} numberOfLines={1}>{t('zmanim.tzeit')}</Text>
      </View>
      {weekDays.map((d, idx) => (
        <RiseIn key={d.date.toDateString()} index={idx}>
          <View style={[styles.weekRow, idx > 0 && styles.rowBorder]}>
            <View style={styles.weekDayCell}>
              <Text style={styles.weekDayName} numberOfLines={1}>
                {idx === 0 ? t('common.today') : weekdayFmt?.format(d.date) ?? d.date.toDateString()}
              </Text>
              <Text style={styles.weekDayDate} numberOfLines={1}>
                {weekDateFmt?.format(d.date) ?? ''}
              </Text>
            </View>
            <Text style={styles.weekTime}>{d.sunrise ? formatTime(d.sunrise, location.timezone) : '—'}</Text>
            <Text style={styles.weekTime}>{d.sunset ? formatTime(d.sunset, location.timezone) : '—'}</Text>
            <Text style={styles.weekTime}>{d.tzeit ? formatTime(d.tzeit, location.timezone) : '—'}</Text>
          </View>
        </RiseIn>
      ))}
    </Card>
  );

  /* --------------------------------------------------------------- layout --- */

  return (
    <Screen>
      {/* --- fixed header: title · location pill · date line --- */}
      <View style={[styles.headerBlock, { paddingTop: Math.max(insets.top + 10, spacing.safeTop) + 12 }]}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>{t('zmanim.title')}</Text>
          <Pressable
            onPress={() => navigation.navigate('Location')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t(`cities.${location.key}`, { defaultValue: location.name })}
            style={({ pressed }) => [styles.pill, pressed && { opacity: 0.75 }]}
          >
            <LinearGradient
              colors={gradients.card}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={[StyleSheet.absoluteFill, { borderRadius: radii.chip }]}
            />
            <PinIcon size={12} color={colors.blue700} strokeWidth={1.8} />
            <Text style={styles.pillText}>{t(`cities.${location.key}`, { defaultValue: location.name })}</Text>
          </Pressable>
        </View>
        <Text style={styles.subtitle}>
          {hebrewDate.hebrew} · {formatGregorianDate(new Date(), i18n.language)}
        </Text>
      </View>

      {/* --- segmented control: today / tomorrow / this week --- */}
      <View style={styles.segmentTrack}>
        {SEGMENTS.map((s) => {
          const active = segment === s.key;
          return (
            <Pressable
              key={s.key}
              onPress={() => onSegment(s.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.segment, active && styles.segmentActive]}
            >
              {active && (
                <LinearGradient
                  colors={gradients.card}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 1 }}
                  style={[StyleSheet.absoluteFill, { borderRadius: 11 }]}
                />
              )}
              <Text style={active ? styles.segmentTextActive : styles.segmentText}>{t(s.labelKey)}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* --- scrolling content (key remounts → rows rise in again) --- */}
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View key={segment}>
          {segment === 'today' && renderDayList(today.zmanim, true)}
          {segment === 'tomorrow' && renderDayList(tomorrowZmanim, false)}
          {segment === 'week' && renderWeek()}
        </View>
      </ScrollView>
    </Screen>
  );
};

export default ZmanimScreen;

/* ---------------------------------------------------------------- styles --- */

const styles = StyleSheet.create({
  headerBlock: {
    paddingHorizontal: spacing.screenX,
    gap: 4,
  },
  headerRow: {
    flexDirection: 'row', // RTL: title renders on the right, pill on the left
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: fonts.frank,
    fontSize: 28,
    lineHeight: 36,
    color: colors.ink,
    textAlign: 'right',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radii.chip,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    // 2n: 0 6px 14px rgba(15,42,74,.06)
    shadowColor: colors.blue700,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 7,
    elevation: 3,
  },
  pillText: {
    fontFamily: fonts.heeboSemi,
    fontSize: 12,
    color: colors.blue700,
  },
  subtitle: {
    fontFamily: fonts.heeboLight,
    fontSize: 13,
    color: colors.muted2,
    textAlign: 'right',
  },
  segmentTrack: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: SEGMENT_TRACK,
    borderRadius: 14,
    padding: 4,
    marginTop: 16,
    marginHorizontal: spacing.screenX,
  },
  segment: {
    flex: 1,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: {
    backgroundColor: colors.card,
    // 2n: 0 2px 8px rgba(15,42,74,.1)
    shadowColor: colors.blue700,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  segmentText: {
    fontFamily: fonts.heeboMedium,
    fontSize: 13.5,
    color: colors.muted2,
  },
  segmentTextActive: {
    fontFamily: fonts.heeboBold,
    fontSize: 13.5,
    color: colors.blue700,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 16,
    paddingHorizontal: spacing.screenX,
    paddingBottom: 20,
  },
  listContent: {
    padding: 0,
  },
  row: {
    flexDirection: 'row', // RTL: icon right → name → leader → time left
    alignItems: 'center',
    gap: 13,
    paddingVertical: 13,
    paddingHorizontal: 18,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  rowPast: {
    opacity: 0.45,
  },
  rowName: {
    flexShrink: 1,
    fontFamily: fonts.heebo,
    fontSize: 14.5,
    color: colors.ink,
    textAlign: 'right',
  },
  leader: {
    flex: 1,
    minWidth: 14,
    height: 2,
    justifyContent: 'center',
  },
  rowTime: {
    fontFamily: fonts.heeboBold,
    fontSize: 15.5,
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  rowNext: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingVertical: 14,
    paddingHorizontal: 18,
    overflow: 'hidden',
  },
  nextTopHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: rgba(colors.white, 0.7),
  },
  nextBar: {
    position: 'absolute',
    start: 0, // logical start = the RIGHT edge in RTL (2n: border-right 3px gold)
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: colors.gold600,
  },
  nextInfo: {
    flex: 1,
  },
  nextName: {
    fontFamily: fonts.heeboBold,
    fontSize: 14.5,
    color: colors.blue700,
    textAlign: 'right',
  },
  nextChipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 1,
  },
  nextChipText: {
    fontFamily: fonts.heeboSemi,
    fontSize: 11.5,
    color: colors.gold800,
    textAlign: 'right',
  },
  nextTime: {
    fontFamily: fonts.heeboXBold,
    fontSize: 16,
    color: colors.blue700,
    fontVariant: ['tabular-nums'],
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.gold600,
  },
  weekHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  weekColLabel: {
    width: 62,
    fontFamily: fonts.heeboSemi,
    fontSize: 10.5,
    color: colors.muted3,
    textAlign: 'center',
  },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 18,
  },
  weekDayCell: {
    flex: 1,
  },
  weekDayName: {
    fontFamily: fonts.heeboSemi,
    fontSize: 13.5,
    color: colors.ink,
    textAlign: 'right',
  },
  weekDayDate: {
    fontFamily: fonts.heeboLight,
    fontSize: 11,
    color: colors.muted2,
    textAlign: 'right',
    marginTop: 1,
  },
  weekTime: {
    width: 62,
    fontFamily: fonts.heeboBold,
    fontSize: 13.5,
    color: colors.ink,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});
