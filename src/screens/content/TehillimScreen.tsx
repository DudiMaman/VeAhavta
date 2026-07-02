/**
 * TehillimScreen — pushed list of all 150 chapters.
 *
 * No dedicated design chunk — follows the 2p dark-tehillim-card language for
 * the hero (deep-blue radial hero gradient, gold glow spot, gold CTA) and the
 * 2n/2o light-list language for the body. HERO: daily portion (monthly cycle
 * via getDailyTehillimPortion), chapter range in Frank Ruhl, pulsing "יום X"
 * badge, gold CTA that gates into the reader. Below: the five books of
 * Tehillim (א׳–ה׳), each a wrap grid of 44px chapter chips — today's portion
 * chapters render as blue-gradient chips with white text. Sections rise in
 * staggered (0.6s / 0.08s). All chips memoized for perf (150 items).
 */
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, InteractionManager, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Defs, RadialGradient as SvgRadialGradient, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, gradients, radii, spacing, rgba } from '../../constants/theme';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { PrimaryButton } from '../../components/PrimaryButton';
import { usePremiumGate } from '../../hooks/usePremiumGate';
import { getDailyTehillimPortion } from '../../services/hebcal';
import { hebrewChapterName } from '../../content/tehillim';

type Props = NativeStackScreenProps<RootStackParamList, 'Tehillim'>;

/* ------------------------------------------------------------- palette --- */

/** rgba() from a #RRGGBB theme hex — keeps color sources in theme.ts */

/** Warm on-dark text tone — exact value from design 2o/2p (#FAF8F4); not yet a theme token */
const WARM_WHITE = '#FAF8F4';
/** Mid gold of the glow spots — 2p radial rgba(210,178,108,…); matches gradients.ctaGold[1] */
const GLOW_GOLD = gradients.ctaGold[1];

/** The five books of Tehillim — traditional splits */
const BOOKS: { from: number; to: number }[] = [
  { from: 1, to: 41 },
  { from: 42, to: 72 },
  { from: 73, to: 89 },
  { from: 90, to: 106 },
  { from: 107, to: 150 },
];

/** Hebrew ordinals for the book headers (liturgical numerals, not UI copy) */
const BOOK_NUMERALS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳'] as const;

/* ------------------------------------------------- local decorative bits --- */

/**
 * Pulsing radial glow spot — approximates the CSS
 * radial-gradient(circle, rgba(210,178,108,α) 0%, transparent 66%)
 * animated with vglow (opacity .35→.85, 5.5s ease-in-out infinite).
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
            <Stop offset="0.66" stopColor={GLOW_GOLD} stopOpacity={0} />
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

/** Gentle infinite pulse (vpulse: scale 1→1.05, 4s) — the "יום X" hero badge */
const PulseBadge = ({ children }: { children: React.ReactNode }) => {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 2000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 2000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <Animated.View
      style={[
        styles.dayBadge,
        {
          opacity: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.88] }),
          transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }],
        },
      ]}
    >
      <LinearGradient
        colors={[rgba(colors.gold400, 0.28), rgba(colors.gold600, 0.14)]}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: 12 }]}
      />
      {children}
    </Animated.View>
  );
};

/* ---------------------------------------------------------- chapter chip --- */

const ChapterChip = memo(
  ({ n, active, onPress }: { n: number; active: boolean; onPress: (n: number) => void }) => {
    const { t } = useTranslation();
    return (
      <Pressable
        onPress={() => onPress(n)}
        accessibilityRole="button"
        accessibilityLabel={t('tehilim.chapterN', { name: hebrewChapterName(n) })}
        style={({ pressed }) => [
          styles.chip,
          active && styles.chipActive,
          pressed && styles.chipPressed,
        ]}
      >
        {active && (
          <LinearGradient
            colors={gradients.primaryButton}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.8, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 13 }]}
          />
        )}
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          minimumFontScale={0.7}
          style={[styles.chipText, active && styles.chipTextActive]}
        >
          {hebrewChapterName(n)}
        </Text>
      </Pressable>
    );
  }
);
ChapterChip.displayName = 'ChapterChip';

/* ----------------------------------------------------------- book section --- */

const BookSection = memo(
  ({
    index,
    from,
    to,
    activeFrom,
    activeTo,
    onChapter,
  }: {
    index: number;
    from: number;
    to: number;
    activeFrom: number;
    activeTo: number;
    onChapter: (n: number) => void;
  }) => {
    const { t } = useTranslation();
    const chapters = useMemo(
      () => Array.from({ length: to - from + 1 }, (_, i) => from + i),
      [from, to]
    );
    return (
      <View style={styles.bookSection}>
        {/* RTL: book title renders right, range label left */}
        <View style={styles.bookHeader}>
          <Text style={styles.bookTitle}>{t('tehilim.book', { num: BOOK_NUMERALS[index] })}</Text>
          <Text style={styles.bookRange}>
            {t('content.chaptersRange', { from: hebrewChapterName(from), to: hebrewChapterName(to) })}
          </Text>
        </View>
        <View style={styles.grid}>
          {chapters.map((n) => (
            <ChapterChip key={n} n={n} active={n >= activeFrom && n <= activeTo} onPress={onChapter} />
          ))}
        </View>
      </View>
    );
  }
);
BookSection.displayName = 'BookSection';

/* ---------------------------------------------------------------- screen --- */

const TehillimScreen = ({ navigation }: Props) => {
  const { t } = useTranslation();
  const { gate } = usePremiumGate();

  const portion = useMemo(() => getDailyTehillimPortion(new Date()), []);
  const [portionFrom, portionTo] = portion.chapters;

  // Books 2-5 mount only after the push transition finishes (perf).
  const [booksReady, setBooksReady] = useState(false);
  useEffect(() => {
    const task = InteractionManager.runAfterInteractions(() => setBooksReady(true));
    return () => task.cancel();
  }, []);

  const openChapter = useCallback(
    (n: number) => {
      Haptics.selectionAsync();
      gate(() => navigation.navigate('TehillimReader', { chapter: n }))();
    },
    [gate, navigation]
  );

  return (
    <Screen>
      <ScreenHeader title={t('tehilim.title')} subtitle={t('tehilim.subtitle')} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* --- HERO: daily portion, dark card (2p language, 2o hero gradient) --- */}
        {/* shadow lives on the outer view — overflow:hidden on the inner one would clip it on iOS */}
        <RiseIn delay={40}>
          <View style={styles.heroShadow}>
          <View style={styles.hero}>
            <LinearGradient
              colors={gradients.heroDark}
              locations={[0, 0.48, 1]}
              start={{ x: 0.85, y: 0 }}
              end={{ x: 0.15, y: 1 }}
              style={[StyleSheet.absoluteFill, { borderRadius: radii.cardLg }]}
            />
            <View style={styles.heroTopHighlight} />
            <GlowSpot id="th-hero-glow" size={240} centerOpacity={0.22} duration={5500} style={styles.heroGlow} />

            {/* RTL: texts render right, pulsing day badge left */}
            <View style={styles.heroTopRow}>
              <View style={styles.heroTexts}>
                <Text style={styles.heroLabel}>{t('tehilim.dailyPortion')}</Text>
                <Text style={styles.heroRange}>
                  {portionFrom === portionTo
                    ? t('tehilim.chapterN', { name: hebrewChapterName(portionFrom) })
                    : t('content.chaptersRange', {
                        from: hebrewChapterName(portionFrom),
                        to: hebrewChapterName(portionTo),
                      })}
                </Text>
                <Text style={styles.heroNote}>{t('tehilim.byMonth')}</Text>
              </View>
              <PulseBadge>
                <Text style={styles.dayBadgeText}>
                  {t('common.day')} {portion.day}
                </Text>
              </PulseBadge>
            </View>

            <PrimaryButton
              title={t('content.readNow')}
              variant="gold"
              height={50}
              onPress={gate(() => navigation.navigate('TehillimReader', { chapter: portionFrom }))}
              style={styles.heroCta}
            />
          </View>
          </View>
        </RiseIn>

        {/* --- five books, chapter chip grids (books 2-5 mount after the
             push transition settles — 150 chips are too heavy for one pass) --- */}
        {(booksReady ? BOOKS : BOOKS.slice(0, 1)).map((b, i) => (
          <RiseIn key={b.from} delay={140 + i * 80}>
            <BookSection
              index={i}
              from={b.from}
              to={b.to}
              activeFrom={portionFrom}
              activeTo={portionTo}
              onChapter={openChapter}
            />
          </RiseIn>
        ))}
      </ScrollView>
    </Screen>
  );
};

export default TehillimScreen;

/* ---------------------------------------------------------------- styles --- */

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: {
    paddingBottom: 32,
  },

  /* hero */
  heroShadow: {
    marginTop: 4,
    marginHorizontal: spacing.screenX,
    borderRadius: radii.cardLg,
    backgroundColor: colors.blue800,
    // 2o hero: 0 4px 10px rgba(15,42,74,.15), 0 24px 52px rgba(15,42,74,.35)
    shadowColor: colors.blue700,
    shadowOffset: { width: 0, height: 24 },
    shadowOpacity: 0.35,
    shadowRadius: 26,
    elevation: 9,
  },
  hero: {
    borderRadius: radii.cardLg,
    padding: 20,
    overflow: 'hidden',
  },
  heroTopHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: rgba(colors.white, 0.12),
  },
  heroGlow: {
    position: 'absolute',
    top: -70,
    left: -30,
    width: 240,
    height: 240,
  },
  heroTopRow: {
    flexDirection: 'row', // RTL: texts right, badge left
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroTexts: {
    flex: 1,
    gap: 2,
  },
  heroLabel: {
    fontFamily: fonts.heeboMedium,
    fontSize: 12.5,
    color: colors.gold500,
    textAlign: 'right',
  },
  heroRange: {
    fontFamily: fonts.frank,
    fontSize: 23,
    lineHeight: 31,
    color: WARM_WHITE,
    textAlign: 'right',
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
  },
  heroNote: {
    fontFamily: fonts.heeboLight,
    fontSize: 12.5,
    color: rgba(WARM_WHITE, 0.6),
    textAlign: 'right',
  },
  dayBadge: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: rgba(colors.gold500, 0.35),
    paddingVertical: 8,
    paddingHorizontal: 13,
    overflow: 'hidden',
  },
  dayBadgeText: {
    fontFamily: fonts.heeboBold,
    fontSize: 12.5,
    color: colors.gold500,
  },
  heroCta: {
    marginTop: 18,
  },

  /* books */
  bookSection: {
    marginTop: 24,
    paddingHorizontal: spacing.screenX,
    gap: 12,
  },
  bookHeader: {
    flexDirection: 'row', // RTL: title right, range left
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 10,
  },
  bookTitle: {
    fontFamily: fonts.heeboBold,
    fontSize: 15.5,
    color: colors.ink,
    textAlign: 'right',
  },
  bookRange: {
    fontFamily: fonts.heebo,
    fontSize: 12,
    color: colors.muted2,
  },
  grid: {
    flexDirection: 'row', // RTL: wraps from the right edge
    flexWrap: 'wrap',
    gap: 9,
  },
  chip: {
    width: 44,
    height: 44,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardBottom,
    alignItems: 'center',
    justifyContent: 'center',
    // no overflow:hidden — the gradient rounds itself, and clipping would kill the active shadow on iOS
  },
  chipActive: {
    borderColor: 'transparent',
    backgroundColor: colors.blue700,
    shadowColor: colors.blue700,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  chipPressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.85,
  },
  chipText: {
    fontFamily: fonts.frankMedium,
    fontSize: 15,
    color: colors.ink,
  },
  chipTextActive: {
    color: colors.white,
  },
});
