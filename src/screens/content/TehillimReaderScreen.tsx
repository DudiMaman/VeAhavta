/**
 * TehillimReaderScreen — reading view for a single Tehillim chapter.
 *
 * No dedicated design chunk — follows the 2n list-card language: warm card
 * reading surface on the light gradient background. Header: chapter name +
 * verse count, with א−/א+ text-size controls (18↔30). Verses render one per
 * line: a small gold Frank Ruhl gematria numeral, then the verse in David
 * Libre with a generous 2.05× line height. Bottom bar (warm, border-top):
 * prev/next chapter — in RTL "next" points LEFT (chapter+1, replaces the
 * route params in place), "prev" points RIGHT; disabled at the 1/150 edges.
 * Premium guard: free users see the lock state (LockIcon + paywall copy +
 * gold CTA) instead of the text — the paywall re-opens on every attempt.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, spacing } from '../../constants/theme';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Card } from '../../components/Card';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ChevronLeftIcon, ChevronRightIcon, LockIcon } from '../../components/icons';
import { usePremiumGate } from '../../hooks/usePremiumGate';
import { getTehillimChapter, hebrewChapterName } from '../../content/tehillim';

type Props = NativeStackScreenProps<RootStackParamList, 'TehillimReader'>;

/* ------------------------------------------------------------ constants --- */

/** rgba() from a #RRGGBB theme hex — keeps color sources in theme.ts */
const rgba = (hex: string, alpha: number) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
};

const MIN_CHAPTER = 1;
const MAX_CHAPTER = 150;

const FONT_MIN = 18;
const FONT_MAX = 30;
const FONT_STEP = 2;
const FONT_DEFAULT = 22;
/** Reading line height per spec: 2.05 × font size */
const LINE_HEIGHT_RATIO = 2.05;

/* -------------------------------------------------------------- gematria --- */

const ONES = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'] as const;
const TENS = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'] as const;
const HUNDREDS = ['', 'ק', 'ר', 'ש', 'ת'] as const;

/**
 * Hebrew numeral for verse numbers (1..176 — chapter קי״ט is the longest).
 * Handles the ט״ו/ט״ז exceptions and geresh/gershayim punctuation.
 */
const verseNumeral = (n: number): string => {
  let v = n;
  let s = '';
  const hundreds = Math.floor(v / 100);
  if (hundreds > 0 && hundreds < HUNDREDS.length) s += HUNDREDS[hundreds];
  v %= 100;
  if (v === 15) s += 'טו';
  else if (v === 16) s += 'טז';
  else s += TENS[Math.floor(v / 10)] + ONES[v % 10];
  if (s.length === 0) return String(n);
  return s.length === 1 ? `${s}׳` : `${s.slice(0, -1)}״${s.slice(-1)}`;
};

/* ------------------------------------------------- local decorative bits --- */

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

const TehillimReaderScreen = ({ route, navigation }: Props) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { isPremium } = usePremiumGate();

  const chapter = Math.min(Math.max(route.params.chapter, MIN_CHAPTER), MAX_CHAPTER);
  const data = useMemo(() => getTehillimChapter(chapter), [chapter]);
  const name = hebrewChapterName(chapter);

  const [fontSize, setFontSize] = useState(FONT_DEFAULT);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [chapter]);

  const adjustFont = (delta: number) => {
    Haptics.selectionAsync();
    setFontSize((s) => Math.min(Math.max(s + delta, FONT_MIN), FONT_MAX));
  };

  /** Prev/next replace the params in place — no stack growth, no re-push animation */
  const goTo = (target: number) => {
    if (target < MIN_CHAPTER || target > MAX_CHAPTER) return;
    Haptics.selectionAsync();
    navigation.setParams({ chapter: target });
  };

  /* --------------------------------------------------- premium lock state --- */

  if (!isPremium) {
    return (
      <Screen>
        <ScreenHeader title={t('tehilim.chapterN', { name })} />
        <View style={styles.lockWrap}>
          <View style={styles.lockCircle}>
            <LinearGradient
              colors={[rgba(colors.gold400, 0.3), rgba(colors.gold600, 0.14)]}
              start={{ x: 0.15, y: 0 }}
              end={{ x: 0.85, y: 1 }}
              style={[StyleSheet.absoluteFill, { borderRadius: 44 }]}
            />
            <LockIcon size={36} color={colors.gold700} strokeWidth={1.5} />
          </View>
          <Text style={styles.lockTitle}>{t('paywall.lockedTitle')}</Text>
          <Text style={styles.lockSubtitle}>{t('paywall.lockedSubtitle')}</Text>
          <PrimaryButton
            title={t('paywall.upgrade')}
            variant="gold"
            onPress={() => navigation.navigate('Paywall')}
            style={styles.lockCta}
          />
        </View>
      </Screen>
    );
  }

  /* ----------------------------------------------------------------- read --- */

  return (
    <Screen>
      <ScreenHeader
        title={t('tehilim.chapterN', { name })}
        subtitle={data ? t('tehilim.verses', { count: data.verses.length }) : undefined}
        trailing={
          <View style={styles.fontControls}>
            {/* RTL: א+ (grow) renders right, א− (shrink) left */}
            <Pressable
              onPress={() => adjustFont(FONT_STEP)}
              disabled={fontSize >= FONT_MAX}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={t('prayers.fontSize')}
              style={({ pressed }) => [
                styles.fontBtn,
                fontSize >= FONT_MAX && styles.fontBtnDisabled,
                pressed && styles.pressedFade,
              ]}
            >
              <Text style={[styles.fontBtnText, styles.fontBtnTextLg]}>א+</Text>
            </Pressable>
            <Pressable
              onPress={() => adjustFont(-FONT_STEP)}
              disabled={fontSize <= FONT_MIN}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={t('prayers.fontSize')}
              style={({ pressed }) => [
                styles.fontBtn,
                fontSize <= FONT_MIN && styles.fontBtnDisabled,
                pressed && styles.pressedFade,
              ]}
            >
              <Text style={styles.fontBtnText}>א−</Text>
            </Pressable>
          </View>
        }
      />

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {data && (
          <RiseIn delay={40}>
            <Card radius={20} contentStyle={styles.readingCardContent}>
              {data.verses.map((verse: string, i: number) => (
                <Text
                  key={i}
                  style={[
                    styles.verse,
                    { fontSize, lineHeight: Math.round(fontSize * LINE_HEIGHT_RATIO) },
                  ]}
                >
                  <Text style={[styles.verseNum, { fontSize: Math.round(fontSize * 0.6) }]}>
                    {verseNumeral(i + 1)}
                  </Text>
                  {'  '}
                  {verse}
                </Text>
              ))}
            </Card>
          </RiseIn>
        )}
      </ScrollView>

      {/* --- bottom chapter nav: warm bar, border-top (2n list language) --- */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        {/* RTL: prev (chevron→right, chapter−1) renders right; next (chevron→left, chapter+1) renders left */}
        <Pressable
          onPress={() => goTo(chapter - 1)}
          disabled={chapter <= MIN_CHAPTER}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('tehilim.chapterN', { name: hebrewChapterName(Math.max(chapter - 1, MIN_CHAPTER)) })}
          style={({ pressed }) => [
            styles.navBtn,
            chapter <= MIN_CHAPTER && styles.navBtnDisabled,
            pressed && styles.pressedFade,
          ]}
        >
          <ChevronRightIcon size={20} color={colors.ink} />
        </Pressable>

        <Text style={styles.bottomLabel}>{t('tehilim.chapterN', { name })}</Text>

        <Pressable
          onPress={() => goTo(chapter + 1)}
          disabled={chapter >= MAX_CHAPTER}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('tehilim.chapterN', { name: hebrewChapterName(Math.min(chapter + 1, MAX_CHAPTER)) })}
          style={({ pressed }) => [
            styles.navBtn,
            chapter >= MAX_CHAPTER && styles.navBtnDisabled,
            pressed && styles.pressedFade,
          ]}
        >
          <ChevronLeftIcon size={20} color={colors.ink} />
        </Pressable>
      </View>
    </Screen>
  );
};

export default TehillimReaderScreen;

/* ---------------------------------------------------------------- styles --- */

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: spacing.screenX,
    paddingTop: 4,
    paddingBottom: 24,
  },
  pressedFade: {
    opacity: 0.7,
  },

  /* header font controls */
  fontControls: {
    flexDirection: 'row', // RTL: א+ right, א− left
    alignItems: 'center',
    gap: 8,
  },
  fontBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  fontBtnDisabled: {
    opacity: 0.4,
  },
  fontBtnText: {
    fontFamily: fonts.frankMedium,
    fontSize: 13,
    color: colors.ink,
  },
  fontBtnTextLg: {
    fontSize: 16,
  },

  /* reading card */
  readingCardContent: {
    paddingVertical: 22,
    paddingHorizontal: 20,
    gap: 2,
  },
  verse: {
    fontFamily: fonts.davidRegular,
    color: colors.ink,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  verseNum: {
    fontFamily: fonts.frank,
    color: colors.gold700,
  },

  /* bottom chapter nav */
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

  /* premium lock state */
  lockWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.screenX + 8,
    paddingBottom: 60,
  },
  lockCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: rgba(colors.gold600, 0.35),
    overflow: 'hidden',
    marginBottom: 20,
  },
  lockTitle: {
    fontFamily: fonts.frank,
    fontSize: 21,
    lineHeight: 28,
    color: colors.ink,
    textAlign: 'center',
  },
  lockSubtitle: {
    fontFamily: fonts.heeboLight,
    fontSize: 14.5,
    lineHeight: 23,
    color: colors.body2,
    textAlign: 'center',
    marginTop: 8,
  },
  lockCta: {
    alignSelf: 'stretch',
    marginTop: 24,
  },
});
