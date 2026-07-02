/**
 * PrayerReaderScreen — THE liturgical reader, the soul of the app.
 *
 * ScreenHeader: prayer title + nusach label, trailing א−/א+ pills that adjust
 * the text size (18↔30px, component state). Warm background, verse-breathing
 * layout: 28px side margins, section titles in Frank Ruhl 700 gold, framed by
 * thin gold rules; optional muted instruction line; the sacred text itself in
 * David Libre at the chosen size with a 2.1× line height, 18px between
 * paragraphs. Sections are filtered by the user's nusach. Free users who reach
 * a premium prayer see the first section fading into a lock card with a gold
 * CTA to the Paywall. A thin gold progress bar under the header tracks the
 * scroll. Ends with a centered gold Star of David between thin rules.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, gradients, radii, spacing } from '../../constants/theme';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import { ScreenHeader } from '../../components/ScreenHeader';
import { PrimaryButton } from '../../components/PrimaryButton';
import { LockIcon, StarOfDavidIcon } from '../../components/icons';
import { usePremiumGate } from '../../hooks/usePremiumGate';
import { useUserStore, type Nusach } from '../../stores/userStore';
import { getPrayer } from '../../content/prayers';
import type { Prayer, PrayerSection } from '../../content/types';

type Props = NativeStackScreenProps<RootStackParamList, 'PrayerReader'>;

/* ------------------------------------------------------------- palette --- */

/** rgba() from a #RRGGBB theme hex — keeps color sources in theme.ts */
const rgba = (hex: string, alpha: number) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
};

/* ------------------------------------------------------------ constants --- */

const FONT_MIN = 18;
const FONT_MAX = 30;
const FONT_STEP = 2;
const FONT_DEFAULT = 22;
/** Verse-breathing line height, per spec: 2.1 × font size */
const LINE_HEIGHT_RATIO = 2.1;

const NUSACH_LABEL_KEY: Record<Nusach, string> = {
  ashkenaz: 'settings.nusachAshkenaz',
  sefard: 'settings.nusachSefard',
  edot_hamizrach: 'settings.nusachEdot',
};

/** Split liturgical text into breathing paragraphs on blank lines */
const toParagraphs = (text: string): string[] =>
  text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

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

/** Centered ornament: thin gold rules framing a small gold Star of David */
const EndOrnament = () => (
  <View style={styles.endRow}>
    <View style={styles.endRule} />
    <StarOfDavidIcon size={18} color={colors.gold600} strokeWidth={1.4} />
    <View style={styles.endRule} />
  </View>
);

/* ---------------------------------------------------------------- screen --- */

const PrayerReaderScreen = ({ route, navigation }: Props) => {
  const { t } = useTranslation();
  const { isPremium } = usePremiumGate();
  const nusach = useUserStore((s) => s.nusach);

  const prayer = useMemo<Prayer | undefined>(
    () => getPrayer(route.params.prayerId),
    [route.params.prayerId]
  );

  const [fontSize, setFontSize] = useState(FONT_DEFAULT);
  const lineHeight = Math.round(fontSize * LINE_HEIGHT_RATIO);

  const adjustFont = (delta: number) => {
    Haptics.selectionAsync();
    setFontSize((s) => Math.min(FONT_MAX, Math.max(FONT_MIN, s + delta)));
  };

  /* thin gold progress bar tracking the scroll offset */
  const scrollY = useRef(new Animated.Value(0)).current;
  const [viewportH, setViewportH] = useState(0);
  const [contentH, setContentH] = useState(0);
  const scrollable = Math.max(1, contentH - viewportH);
  const barWidth = scrollY.interpolate({
    inputRange: [0, scrollable],
    outputRange: ['0%', '100%'],
    extrapolate: 'clamp',
  });

  /* sections for the user's nusach */
  const sections = useMemo<PrayerSection[]>(
    () => (prayer ? prayer.sections.filter((s: PrayerSection) => !s.nusach || s.nusach.includes(nusach)) : []),
    [prayer, nusach]
  );

  /* ------------------------------------------------------- empty state --- */

  if (!prayer) {
    return (
      <Screen>
        <ScreenHeader title={t('prayers.title')} />
        <View style={styles.emptyWrap}>
          <StarOfDavidIcon size={44} color={colors.gold500} strokeWidth={1.2} />
          {/* i18n: no key for a missing prayer — Hebrew literal, reported */}
          <Text style={styles.emptyText}>{t('prayers.notFound')}</Text>
        </View>
      </Screen>
    );
  }

  const unlocked = isPremium || !prayer.premium;
  const visibleSections = unlocked ? sections : sections.slice(0, 1);

  /* font-size pills — trailing element of the header */
  const fontControls = (
    <View style={styles.fontControls}>
      <Pressable
        onPress={() => adjustFont(-FONT_STEP)}
        disabled={fontSize <= FONT_MIN}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={t('prayers.fontSize')}
        style={({ pressed }) => [
          styles.fontPill,
          fontSize <= FONT_MIN && styles.fontPillDisabled,
          pressed && styles.pressedFade,
        ]}
      >
        <Text style={[styles.fontPillText, { fontSize: 12 }]}>א−</Text>
      </Pressable>
      <Pressable
        onPress={() => adjustFont(FONT_STEP)}
        disabled={fontSize >= FONT_MAX}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={t('prayers.fontSize')}
        style={({ pressed }) => [
          styles.fontPill,
          fontSize >= FONT_MAX && styles.fontPillDisabled,
          pressed && styles.pressedFade,
        ]}
      >
        <Text style={[styles.fontPillText, { fontSize: 15 }]}>א+</Text>
      </Pressable>
    </View>
  );

  return (
    <Screen>
      <ScreenHeader
        title={prayer.titleHe}
        subtitle={`${t('prayers.nusach')} ${t(NUSACH_LABEL_KEY[nusach])}`}
        trailing={fontControls}
      />

      {/* thin gold scroll-progress bar */}
      <View style={styles.progressTrack}>
        <Animated.View style={[styles.progressFill, { width: barWidth }]}>
          <LinearGradient
            colors={gradients.goldBar}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        onLayout={(e) => setViewportH(e.nativeEvent.layout.height)}
        onContentSizeChange={(_w, h) => setContentH(h)}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
          useNativeDriver: false,
        })}
        scrollEventThrottle={16}
      >
        <RiseIn delay={40}>
          <View>
            {visibleSections.map((section: PrayerSection, idx: number) => (
              <View key={section.id} style={[styles.section, idx === 0 && styles.sectionFirst]}>
                {/* section title framed by thin gold rules */}
                <View style={styles.sectionTitleRow}>
                  <View style={styles.rule} />
                  <Text style={styles.sectionTitle}>{section.title}</Text>
                  <View style={styles.rule} />
                </View>

                {!!section.instruction && <Text style={styles.instruction}>{section.instruction}</Text>}

                <View style={styles.sectionBody}>
                  {toParagraphs(section.text).map((paragraph, pIdx) => (
                    <Text key={pIdx} style={[styles.prayerText, { fontSize, lineHeight }]}>
                      {paragraph}
                    </Text>
                  ))}
                </View>
              </View>
            ))}

            {/* free users: fade the teaser out into the warm background */}
            {!unlocked && (
              <LinearGradient
                colors={[rgba(colors.bgBottomAlt, 0), colors.bgBottomAlt]}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={styles.teaserFade}
                pointerEvents="none"
              />
            )}
          </View>
        </RiseIn>

        {unlocked ? (
          <EndOrnament />
        ) : (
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
        )}
      </ScrollView>
    </Screen>
  );
};

export default PrayerReaderScreen;

/* ---------------------------------------------------------------- styles --- */

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: {
    // verse-breathing layout: generous 28px side margins per spec
    paddingHorizontal: 28,
    paddingBottom: 48,
  },
  pressedFade: {
    opacity: 0.7,
  },

  /* header font controls */
  fontControls: {
    flexDirection: 'row', // RTL: א− renders right, א+ left
    alignItems: 'center',
    gap: 6,
  },
  fontPill: {
    minWidth: 36,
    height: 32,
    paddingHorizontal: 9,
    borderRadius: radii.chip,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    // near shadow of the spec card shadow
    shadowColor: colors.blue700,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 7,
    elevation: 2,
  },
  fontPillDisabled: {
    opacity: 0.35,
  },
  fontPillText: {
    fontFamily: fonts.heeboSemi,
    color: colors.ink,
  },

  /* scroll progress */
  progressTrack: {
    height: 3,
    marginHorizontal: spacing.screenX,
    marginBottom: 6,
    borderRadius: radii.chip,
    backgroundColor: rgba(colors.gold600, 0.16),
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radii.chip,
    overflow: 'hidden',
    alignSelf: 'flex-start', // logical start = right edge in RTL
  },

  /* sections */
  section: {
    marginTop: 30,
  },
  sectionFirst: {
    marginTop: 12,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rule: {
    flex: 1,
    height: 1,
    backgroundColor: rgba(colors.gold600, 0.4),
  },
  sectionTitle: {
    fontFamily: fonts.frank,
    fontSize: 17,
    lineHeight: 24,
    color: colors.gold700,
    textAlign: 'center',
  },
  instruction: {
    fontFamily: fonts.heebo,
    fontSize: 12.5,
    lineHeight: 19,
    color: colors.muted2,
    textAlign: 'center',
    marginTop: 8,
  },
  sectionBody: {
    marginTop: 10,
    gap: 18, // paragraph spacing per spec
  },
  prayerText: {
    fontFamily: fonts.davidRegular,
    color: colors.ink,
    textAlign: 'right',
    writingDirection: 'rtl',
  },

  /* end ornament */
  endRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 34,
  },
  endRule: {
    flex: 1,
    height: 1,
    backgroundColor: rgba(colors.gold600, 0.4),
  },

  /* free-tier lock */
  teaserFade: {
    position: 'absolute',
    left: -28, // bleed across the 28px content margins
    right: -28,
    bottom: 0,
    height: 130,
  },
  lockCard: {
    marginTop: -8,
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
