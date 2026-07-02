/**
 * DailyContentScreen (2p) — תוכן יומי ומנהגים.
 *
 * Header: David Libre title + Hebrew-date subtitle. Main parchment card:
 * gold tag pill, Frank Ruhl title, body — premium users get the full body with
 * save/share actions; free users get a 3-line teaser under a soft parchment
 * fade + lock pill + gold mini-CTA to the Paywall. Below: dark "תהילים יומי"
 * card (daily portion, 56% gold progress bar) and a light "קריאת שמע" card —
 * both premium-gated. "עוד השבוע": weekly items expanding inline (Animated)
 * to the full body + source. Sections rise in staggered (0.6s / 0.1–0.25s).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Defs, RadialGradient as SvgRadialGradient, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { MainTabsParamList, RootStackParamList } from '../../navigation/types';
import { colors, fonts, gradients, radii, spacing, rgba } from '../../constants/theme';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import {
  BookIcon,
  BookmarkIcon,
  CandleIcon,
  ChevronLeftIcon,
  LockIcon,
  ScrollIcon,
  ShareIcon,
  StarIcon,
  SunIcon,
  type IconProps,
} from '../../components/icons';
import { useDayStamp, useHebrewToday } from '../../hooks/useZmanim';
import { usePremiumGate } from '../../hooks/usePremiumGate';
import { getDailyTehillimPortion } from '../../services/hebcal';
import { getDailyItem, getWeeklyItems } from '../../content/dailyContent';
import { hebrewChapterName } from '../../content/tehillim';
import type { DailyItem } from '../../content/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabsParamList, 'DailyContent'>,
  NativeStackScreenProps<RootStackParamList>
>;

/* ------------------------------------------------------------- palette --- */

/** rgba() from a #RRGGBB theme hex — keeps color sources in theme.ts */

/** Warm on-dark text tone — exact value from design 2p (#FAF8F4); not yet a theme token */
const WARM_WHITE = '#FAF8F4';
/** Row-card trailing chevron gray — exact value from design 2p (#B7BCC7); not yet a theme token */
const CHEVRON_GRAY = '#B7BCC7';
/** Muted text on parchment — exact value from design 2p (#B0A585); not yet a theme token */
const PARCHMENT_MUTED = '#B0A585';
/** Mid gold of the glow spots — 2p radial rgba(210,178,108,…); matches gradients.ctaGold[1] */
const GLOW_GOLD = gradients.ctaGold[1];

/** Static 56% progress on the daily-tehillim bar, per design 2p */
const TEHILLIM_PROGRESS = '56%';

/** Rough Hebrew reading time in minutes (the "X דק׳" chips of 2p) */
const readMinutes = (text: string) => Math.max(2, Math.round(text.split(/\s+/).length / 120));

/* ------------------------------------------------- local decorative bits --- */

/**
 * Pulsing radial glow spot — approximates the CSS
 * radial-gradient(circle, rgba(210,178,108,α) 0%, transparent 70%)
 * animated with vglow (opacity .35→.85, 4.5–5s ease-in-out infinite).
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

/* ----------------------------------------------------------- weekly row --- */

const WEEK_ICONS: React.ComponentType<IconProps>[] = [CandleIcon, SunIcon, BookIcon, StarIcon, ScrollIcon];

const WeeklyRow = ({
  item,
  index,
  gate,
}: {
  item: DailyItem;
  index: number;
  gate: (action: () => void) => () => void;
}) => {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const v = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(v, {
      toValue: expanded ? 1 : 0,
      duration: 240,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [v, expanded]);

  const Icon = WEEK_ICONS[index % WEEK_ICONS.length];
  const goldBadge = index % 2 === 1;

  const toggle = () => {
    Haptics.selectionAsync();
    setExpanded((e) => !e);
  };

  return (
    <View style={index > 0 && styles.rowBorder}>
      <Pressable
        onPress={gate(toggle)}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        style={({ pressed }) => [styles.weekRow, pressed && styles.pressedFade]}
      >
        {/* icon badge — blue-tint / gold-tint alternating, per 2p */}
        <View style={styles.rowBadge}>
          <LinearGradient
            colors={goldBadge ? [rgba(colors.gold400, 0.3), rgba(colors.gold600, 0.14)] : gradients.blueTint}
            start={{ x: 0.15, y: 0 }}
            end={{ x: 0.85, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 12 }]}
          />
          <Icon size={18} color={goldBadge ? colors.gold800 : colors.blue700} strokeWidth={goldBadge ? 1.6 : 1.5} />
        </View>
        <View style={styles.rowText}>
          <Text style={styles.rowTitle} numberOfLines={expanded ? undefined : 1}>
            {item.title}
          </Text>
          <Text style={styles.rowSub} numberOfLines={1}>
            {item.tag} · {t('content.readingMinutes', { count: readMinutes(item.body) })}
          </Text>
        </View>
        <Animated.View
          style={{
            transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-90deg'] }) }],
          }}
        >
          <ChevronLeftIcon size={15} color={CHEVRON_GRAY} strokeWidth={2} />
        </Animated.View>
      </Pressable>
      {expanded && (
        <Animated.View
          style={[
            styles.rowExpanded,
            {
              opacity: v,
              transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }],
            },
          ]}
        >
          <Text style={styles.rowBody}>{item.body}</Text>
          {!!item.source && <Text style={styles.rowSource}>{item.source}</Text>}
        </Animated.View>
      )}
    </View>
  );
};

/* ---------------------------------------------------------------- screen --- */

const DailyContentScreen = ({ navigation }: Props) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const hebrewDate = useHebrewToday();
  const { isPremium, gate, openPaywall } = usePremiumGate();

  // Keyed on the day stamp so an app left open across midnight rolls over.
  const dayStamp = useDayStamp();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- dayStamp stands in for "today"
  const today = useMemo(() => new Date(), [dayStamp]);
  const item = useMemo<DailyItem>(() => getDailyItem(today), [today]);
  const weekly = useMemo<DailyItem[]>(() => getWeeklyItems(today), [today]);
  const portion = useMemo(() => getDailyTehillimPortion(today), [today]);
  const [fromChapter, toChapter] = portion.chapters;

  const [saved, setSaved] = useState(false);
  const [showSource, setShowSource] = useState(false);

  const onSave = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSaved((s) => !s);
  };

  const onShare = () => {
    Haptics.selectionAsync();
    Share.share({ message: `${item.title}\n\n${item.body}` }).catch(() => undefined);
  };

  

  /* ------------------------------------------------- main parchment card --- */

  const renderMainCard = () => (
    <Card variant="parchment" radius={radii.cardLg} emphasized style={styles.mainCard} contentStyle={styles.mainCardContent}>
      <GlowSpot id="dc-glow-parchment" size={170} centerOpacity={0.22} duration={5000} style={styles.mainGlow} />

      {/* tag pill + reading time */}
      <View style={styles.tagRow}>
        <View style={styles.tagPill}>
          <LinearGradient
            colors={[rgba(colors.gold400, 0.35), rgba(colors.gold600, 0.18)]}
            start={{ x: 0.15, y: 0 }}
            end={{ x: 0.85, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: radii.chip }]}
          />
          <Text style={styles.tagText}>{item.tag}</Text>
        </View>
        <Text style={styles.readTime}>{t('content.readingMinutes', { count: readMinutes(item.body) })}</Text>
      </View>

      <Text style={styles.mainTitle}>{item.title}</Text>

      {isPremium ? (
        <>
          <Text style={styles.mainBody}>{item.body}</Text>
          {showSource && !!item.source && <Text style={styles.mainSource}>{item.source}</Text>}
          <View style={styles.footerRow}>
            {item.source ? (
              <Pressable
                onPress={() => setShowSource((s) => !s)}
                hitSlop={8}
                accessibilityRole="button"
                style={({ pressed }) => [styles.readMore, pressed && styles.pressedFade]}
              >
                <Text style={styles.readMoreText}>{t('content.readMore')}</Text>
                <ChevronLeftIcon size={13} color={colors.gold800} strokeWidth={2} />
              </Pressable>
            ) : (
              <View />
            )}
            <View style={styles.actionsRow}>
              <Pressable
                onPress={onSave}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={t('common.save')}
                accessibilityState={{ selected: saved }}
                style={({ pressed }) => [styles.actionBtn, pressed && styles.pressedFade]}
              >
                <BookmarkIcon size={14} color={colors.gold800} strokeWidth={1.7} filled={saved} />
              </Pressable>
              <Pressable
                onPress={onShare}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={t('common.share')}
                style={({ pressed }) => [styles.actionBtn, pressed && styles.pressedFade]}
              >
                <ShareIcon size={14} color={colors.gold800} strokeWidth={1.6} />
              </Pressable>
            </View>
          </View>
        </>
      ) : (
        <>
          {/* free tier: 3-line teaser under a soft parchment fade */}
          <View>
            <Text style={styles.mainBody} numberOfLines={3}>
              {item.body}
            </Text>
            <LinearGradient
              colors={[rgba(colors.parchmentBottom, 0), colors.parchmentBottom]}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={styles.teaserFade}
              pointerEvents="none"
            />
          </View>
          <View style={styles.lockRow}>
            <View style={styles.lockPill}>
              <LockIcon size={13} color={colors.gold800} strokeWidth={1.7} />
              <Text style={styles.lockText} numberOfLines={1}>
                {t('paywall.lockedTitle')}
              </Text>
            </View>
            <Pressable
              onPress={openPaywall}
              accessibilityRole="button"
              style={({ pressed }) => [styles.lockCta, pressed && styles.pressedScale]}
            >
              <LinearGradient
                colors={gradients.ctaGold}
                locations={gradients.ctaGoldLocations}
                start={{ x: 0.1, y: 0 }}
                end={{ x: 0.9, y: 1 }}
                style={[StyleSheet.absoluteFill, { borderRadius: radii.chip }]}
              />
              <Text style={styles.lockCtaText}>{t('paywall.upgrade')}</Text>
            </Pressable>
          </View>
        </>
      )}
    </Card>
  );

  /* ---------------------------------------------------------------- render --- */

  return (
    <Screen>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingTop: Math.max(insets.top + 10, spacing.safeTop) + 12 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* --- header: title + hebrew date --- */}
        <View style={styles.headerBlock}>
          <Text style={styles.title}>{t('content.title')}</Text>
          <Text style={styles.subtitle}>{hebrewDate.hebrew} · {t('content.subtitle')}</Text>
        </View>

        {/* --- main parchment card --- */}
        <RiseIn delay={50}>
          {isPremium ? (
            renderMainCard()
          ) : (
            <Pressable onPress={openPaywall} accessibilityRole="button">
              {renderMainCard()}
            </Pressable>
          )}
        </RiseIn>

        {/* --- duo: daily tehillim (dark) + kriat shema (light) --- */}
        <RiseIn delay={150}>
          <View style={styles.duoRow}>
            {/* dark tehillim card */}
            <Pressable
              onPress={gate(() => navigation.navigate('TehillimReader', { chapter: fromChapter }))}
              accessibilityRole="button"
              style={({ pressed }) => [styles.darkCard, pressed && styles.pressedScale]}
            >
              <LinearGradient
                colors={[colors.blue500, colors.blue700, colors.blue800]}
                locations={[0, 0.6, 1]}
                start={{ x: 0.85, y: 0 }}
                end={{ x: 0.15, y: 1 }}
                style={[StyleSheet.absoluteFill, { borderRadius: radii.card }]}
              />
              <View style={styles.darkTopHighlight} />
              <GlowSpot id="dc-glow-dark" size={120} centerOpacity={0.24} duration={4500} style={styles.darkGlow} />
              <BookIcon size={19} color={colors.gold500} strokeWidth={1.6} />
              <Text style={styles.darkTitle}>{t('content.dailyTehilim')}</Text>
              <Text style={styles.darkSub} numberOfLines={1}>
                {fromChapter === toChapter
                  ? t('tehilim.chapterN', { name: hebrewChapterName(fromChapter) })
                  : t('content.chaptersRange', {
                      from: hebrewChapterName(fromChapter),
                      to: hebrewChapterName(toChapter),
                    })}{' '}
                · {t('common.day')} {portion.day}
              </Text>
              <View style={styles.progressTrack}>
                <LinearGradient
                  colors={gradients.goldBar}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.progressFill}
                />
              </View>
              <View style={styles.miniCtaRow}>
                <Text style={styles.darkCtaText}>{t('content.readNow')}</Text>
                <ChevronLeftIcon size={12} color={WARM_WHITE} strokeWidth={2} />
              </View>
            </Pressable>

            {/* light kriat-shema card */}
            <Pressable
              // Kriyat Shema is the free prayer — no paywall gate on it.
              onPress={() => navigation.navigate('PrayerReader', { prayerId: 'shema' })}
              accessibilityRole="button"
              style={({ pressed }) => [styles.lightCardWrap, pressed && styles.pressedScale]}
            >
              <Card radius={radii.card} style={styles.lightCard} contentStyle={styles.lightCardContent}>
                <View style={styles.lightBadge}>
                  <LinearGradient
                    colors={gradients.blueTint}
                    start={{ x: 0.15, y: 0 }}
                    end={{ x: 0.85, y: 1 }}
                    style={[StyleSheet.absoluteFill, { borderRadius: 10 }]}
                  />
                  <BookIcon size={17} color={colors.blue700} strokeWidth={1.6} />
                </View>
                <Text style={styles.lightTitle}>{t('content.kriatShema')}</Text>
                <Text style={styles.lightSub} numberOfLines={1}>
                  שְׁמַע יִשְׂרָאֵל...
                </Text>
                <View style={styles.miniCtaRow}>
                  <Text style={styles.lightCtaText}>{t('content.readNow')}</Text>
                  <ChevronLeftIcon size={12} color={colors.gold800} strokeWidth={2} />
                </View>
              </Card>
            </Pressable>
          </View>
        </RiseIn>

        {/* --- more this week --- */}
        <RiseIn delay={250}>
          <View style={styles.weekSection}>
            <Text style={styles.sectionTitle}>{t('content.moreThisWeek')}</Text>
            <Card radius={radii.card} contentStyle={styles.weekCardContent}>
              {weekly.map((w, idx) => (
                <WeeklyRow key={w.id} item={w} index={idx} gate={gate} />
              ))}
            </Card>
          </View>
        </RiseIn>
      </ScrollView>
    </Screen>
  );
};

export default DailyContentScreen;

/* ---------------------------------------------------------------- styles --- */

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: {
    paddingBottom: 28,
  },
  pressedScale: {
    transform: [{ scale: 0.98 }],
  },
  pressedFade: {
    opacity: 0.75,
  },

  /* header */
  headerBlock: {
    paddingHorizontal: spacing.screenX,
  },
  title: {
    // 2p: David Libre 700 28px #17273D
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

  /* main parchment card */
  mainCard: {
    marginTop: 16,
    marginHorizontal: spacing.screenX,
    // 2p: border 1px rgba(194,161,91,.35) + border-top 2.5px #DDBE7B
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
  mainCardContent: {
    padding: 22,
    gap: 12,
  },
  mainGlow: {
    position: 'absolute',
    top: -46,
    left: -46,
    width: 170,
    height: 170,
  },
  tagRow: {
    flexDirection: 'row', // RTL: pill renders right, reading time to its left
    alignItems: 'center',
    gap: 8,
  },
  tagPill: {
    borderRadius: radii.chip,
    overflow: 'hidden',
    paddingVertical: 4,
    paddingHorizontal: 11,
  },
  tagText: {
    fontFamily: fonts.heeboBold,
    fontSize: 11.5,
    color: colors.gold800,
  },
  readTime: {
    fontFamily: fonts.heebo,
    fontSize: 11.5,
    color: PARCHMENT_MUTED,
  },
  mainTitle: {
    fontFamily: fonts.frank,
    fontSize: 23,
    lineHeight: 31,
    color: colors.ink,
    textAlign: 'right',
  },
  mainBody: {
    fontFamily: fonts.heeboLight,
    fontSize: 14,
    lineHeight: 24,
    color: colors.body2,
    textAlign: 'right',
  },
  mainSource: {
    fontFamily: fonts.heeboMedium,
    fontSize: 12,
    color: colors.gold800,
    textAlign: 'right',
  },
  footerRow: {
    flexDirection: 'row', // RTL: read-more right, action circles left
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  readMore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  readMoreText: {
    fontFamily: fonts.heeboSemi,
    fontSize: 13.5,
    color: colors.gold800,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: rgba(colors.white, 0.75),
    alignItems: 'center',
    justifyContent: 'center',
    // 2p: 0 4px 12px rgba(169,135,63,.15)
    shadowColor: colors.gold800,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 2,
  },

  /* free-tier lock */
  teaserFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 48,
  },
  lockRow: {
    flexDirection: 'row', // RTL: lock pill right, gold CTA left
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 2,
  },
  lockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
    borderRadius: radii.chip,
    borderWidth: 1,
    borderColor: rgba(colors.gold600, 0.35),
    backgroundColor: rgba(colors.white, 0.6),
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  lockText: {
    flexShrink: 1,
    fontFamily: fonts.heeboSemi,
    fontSize: 12,
    color: colors.gold800,
  },
  lockCta: {
    borderRadius: radii.chip,
    overflow: 'hidden',
    paddingVertical: 8,
    paddingHorizontal: 14,
    // small-scale variant of the spec gold CTA shadow
    shadowColor: colors.gold700,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
    backgroundColor: colors.gold600,
  },
  lockCtaText: {
    fontFamily: fonts.heeboBold,
    fontSize: 12.5,
    color: colors.blue800,
  },

  /* duo row */
  duoRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: spacing.screenX,
    marginTop: 16,
  },
  darkCard: {
    flex: 1,
    borderRadius: radii.card,
    overflow: 'hidden',
    paddingVertical: 15,
    paddingHorizontal: 16,
    gap: 6,
    backgroundColor: colors.blue800,
    // 2p: 0 3px 8px rgba(15,42,74,.15), 0 18px 38px rgba(15,42,74,.32)
    shadowColor: colors.blue700,
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.32,
    shadowRadius: 19,
    elevation: 8,
  },
  darkTopHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: rgba(colors.white, 0.14),
  },
  darkGlow: {
    position: 'absolute',
    top: -30,
    left: -30,
    width: 120,
    height: 120,
  },
  darkTitle: {
    fontFamily: fonts.heeboBold,
    fontSize: 14.5,
    color: WARM_WHITE,
    textAlign: 'right',
  },
  darkSub: {
    fontFamily: fonts.heebo,
    fontSize: 12,
    color: rgba(WARM_WHITE, 0.6),
    textAlign: 'right',
  },
  progressTrack: {
    height: 4,
    borderRadius: radii.chip,
    backgroundColor: rgba(colors.white, 0.14),
    marginTop: 4,
    overflow: 'hidden',
  },
  progressFill: {
    width: TEHILLIM_PROGRESS,
    height: '100%',
    borderRadius: radii.chip,
    alignSelf: 'flex-start', // logical start = right edge in RTL
  },
  miniCtaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  darkCtaText: {
    fontFamily: fonts.heeboSemi,
    fontSize: 12,
    color: WARM_WHITE,
  },
  lightCardWrap: {
    flex: 1,
  },
  lightCard: {
    flex: 1,
  },
  lightCardContent: {
    flex: 1,
    paddingVertical: 15,
    paddingHorizontal: 16,
    gap: 6,
  },
  lightBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lightTitle: {
    fontFamily: fonts.heeboBold,
    fontSize: 14.5,
    color: colors.ink,
    textAlign: 'right',
  },
  lightSub: {
    fontFamily: fonts.heebo,
    fontSize: 12,
    color: colors.muted2,
    textAlign: 'right',
  },
  lightCtaText: {
    fontFamily: fonts.heeboSemi,
    fontSize: 12,
    color: colors.gold800,
  },

  /* more this week */
  weekSection: {
    paddingHorizontal: spacing.screenX,
    marginTop: 22,
    gap: 10,
  },
  sectionTitle: {
    fontFamily: fonts.heeboBold,
    fontSize: 15.5,
    color: colors.ink,
    textAlign: 'right',
  },
  weekCardContent: {
    padding: 0,
  },
  weekRow: {
    flexDirection: 'row', // RTL: badge right → texts → chevron left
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
  rowText: {
    flex: 1,
    gap: 1,
  },
  rowTitle: {
    fontFamily: fonts.heeboSemi,
    fontSize: 14,
    color: colors.ink,
    textAlign: 'right',
  },
  rowSub: {
    fontFamily: fonts.heebo,
    fontSize: 12,
    color: colors.muted2,
    textAlign: 'right',
  },
  rowExpanded: {
    paddingStart: 69, // aligns under the text column (16 + 40 + 13)
    paddingEnd: 16,
    paddingBottom: 14,
    gap: 6,
  },
  rowBody: {
    fontFamily: fonts.heeboLight,
    fontSize: 13.5,
    lineHeight: 22,
    color: colors.body2,
    textAlign: 'right',
  },
  rowSource: {
    fontFamily: fonts.heeboMedium,
    fontSize: 11.5,
    color: colors.gold800,
    textAlign: 'right',
  },
});
