/**
 * ProfileScreen — האזור האישי. Pushed screen (back header).
 * Mirrors the 2e "המסע היהודי שלי" journey card (gold-top card, blue radial
 * avatar + gold Star of David, 4 summary rows with gold check circles rising
 * in staggered, gold "מותאם אישית 92%" progress bar, floating gold sparkles)
 * and the 2r profile-card row styling for the stats / goals / edit sections.
 * Signed-out users get a sign-in prompt card on top (→ SignIn).
 */
import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Defs, Polygon, RadialGradient as SvgRadialGradient, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, gradients, radii, spacing } from '../../constants/theme';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Card } from '../../components/Card';
import { PrimaryButton } from '../../components/PrimaryButton';
import {
  BellIcon,
  BookIcon,
  CheckIcon,
  ChevronLeftIcon,
  PinIcon,
  StarOfDavidIcon,
  UserIcon,
  type IconProps,
} from '../../components/icons';
import {
  useUserStore,
  type ConnectionLevel,
  type Goal,
  type Nusach,
} from '../../stores/userStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useLocation } from '../../hooks/useZmanim';

type Props = NativeStackScreenProps<RootStackParamList, 'Profile'>;

/* --------------------------------------------------------------- helpers --- */

/** rgba() from a #RRGGBB theme hex — keeps color sources in theme.ts */
const rgba = (hex: string, alpha: number) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
};

/** Gold tint (spec): rgba(224,193,118,.3) → rgba(194,161,91,.14) */
const GOLD_TINT = [rgba(colors.gold400, 0.3), rgba(colors.gold600, 0.14)] as const;
// Exact 2e/2r values not covered by theme tokens:
const PROGRESS_TRACK = '#EFEBE1'; // journey progress-bar track (2e)
const CHEVRON_GREY = '#B7BCC7'; // settings-row forward chevron (2r)

/* ------------------------------------------------------------- key maps --- */

const NUSACH_KEY: Record<Nusach, string> = {
  ashkenaz: 'settings.nusachAshkenaz',
  sefard: 'settings.nusachSefard',
  edot_hamizrach: 'settings.nusachEdot',
};

const CONNECTION_KEY: Record<Exclude<ConnectionLevel, null>, string> = {
  observant: 'quiz.connObservant',
  traditional: 'quiz.connTraditional',
  connecting: 'quiz.connConnecting',
  curious: 'quiz.connCurious',
};

const GOAL_KEY: Record<Goal, string> = {
  tefila: 'quiz.goalTefila',
  zmanim: 'quiz.goalZmanim',
  shabbat: 'quiz.goalShabbat',
  learning: 'quiz.goalLearning',
  tehilim: 'quiz.goalTehilim',
  habits: 'quiz.goalHabits',
};

// Demo values — pending a stats store (streak / chapters read / prayers completed).
const DEMO_STATS = [
  { labelKey: 'profile.streak', value: '7' },
  { labelKey: 'profile.chaptersRead', value: '23' },
  { labelKey: 'profile.prayersCompleted', value: '12' },
] as const;

/* -------------------------------------------------------- micro pieces --- */

/** One-shot rise-in (vrise: translateY 16 → 0 + fade, .6s ease-out) */
const Rise = ({
  delay,
  style,
  children,
}: {
  delay: number;
  style?: ViewStyle;
  children: React.ReactNode;
}) => {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 600,
      delay,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [v, delay]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: v,
          transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};

/** Filled 8-point gold sparkle (exact 2e polygon) */
const SparkleFilled = ({ size = 22, color = colors.gold500 }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Polygon points="12,2 14.4,9.6 22,12 14.4,14.4 12,22 9.6,14.4 2,12 9.6,9.6" fill={color} />
  </Svg>
);

/** 46px avatar — radial-gradient(circle at 36% 28%, #22497A, #123156 55%, #0C2340) */
const JourneyAvatar = () => (
  <View style={styles.avatarShadow}>
    <Svg width={46} height={46} viewBox="0 0 46 46">
      <Defs>
        <SvgRadialGradient id="profileAvatarGrad" cx="36%" cy="28%" r="85%">
          <Stop offset="0" stopColor={colors.blue500b} />
          <Stop offset="0.55" stopColor={colors.blue600} />
          <Stop offset="1" stopColor={colors.blue800} />
        </SvgRadialGradient>
      </Defs>
      <Circle cx={23} cy={23} r={23} fill="url(#profileAvatarGrad)" />
    </Svg>
    <View style={styles.avatarIcon}>
      <StarOfDavidIcon size={22} color={colors.gold500} strokeWidth={1.3} />
    </View>
    {/* inset 0 1px 0 rgba(255,255,255,.18) */}
    <View pointerEvents="none" style={styles.avatarInset} />
  </View>
);

/** Journey summary row: blue-tint icon badge, label + value, gold check circle */
const JourneyRow = ({
  Icon,
  label,
  value,
  delay,
}: {
  Icon: React.ComponentType<IconProps>;
  label: string;
  value: string;
  delay: number;
}) => (
  <Rise delay={delay} style={styles.journeyRow}>
    <View style={styles.rowBadge}>
      <LinearGradient
        colors={gradients.blueTint}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Icon size={15} color={colors.blue700} strokeWidth={1.5} />
    </View>
    <View style={styles.rowTexts}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
    <View style={styles.goldCheck}>
      <LinearGradient
        colors={[rgba(colors.gold400, 0.4), rgba(colors.gold600, 0.2)]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <CheckIcon size={10} color={colors.gold800} strokeWidth={2.8} />
    </View>
  </Rise>
);

/* ---------------------------------------------------------------- screen --- */

const ProfileScreen = ({ navigation }: Props) => {
  const { t } = useTranslation();

  const user = useUserStore((s) => s.user);
  const nusach = useUserStore((s) => s.nusach);
  const connectionLevel = useUserStore((s) => s.connectionLevel);
  const goals = useUserStore((s) => s.goals);
  const location = useLocation();

  const masterEnabled = useSettingsStore((s) => s.masterRemindersEnabled);
  const reminders = useSettingsStore((s) => s.reminders);
  const activeReminders = masterEnabled
    ? Object.values(reminders).filter((r) => r.enabled).length
    : 0;

  const memberSince = useMemo(() => {
    if (!user?.createdAt) return '—';
    try {
      return new Intl.DateTimeFormat('he-IL', { month: 'long', year: 'numeric' }).format(
        new Date(user.createdAt)
      );
    } catch {
      return '—';
    }
  }, [user?.createdAt]);

  /* --- infinite sparkle animations (vpulse 4s / vfloat2 5s) --------------- */
  const pulse = useRef(new Animated.Value(0)).current;
  const float = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 2000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 2000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 2500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 2500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    pulseLoop.start();
    floatLoop.start();
    return () => {
      pulseLoop.stop();
      floatLoop.stop();
    };
  }, [pulse, float]);

  const onEditDetails = () => {
    Haptics.selectionAsync().catch(() => {});
    navigation.navigate('Quiz');
  };

  const onSignIn = () => {
    Haptics.selectionAsync().catch(() => {});
    navigation.navigate('SignIn');
  };

  return (
    <Screen>
      <ScreenHeader title={t('profile.title')} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* sign-in prompt (signed-out only) */}
        {!user && (
          <Rise delay={0}>
            <Card emphasized contentStyle={styles.signInContent}>
              <View style={styles.signInRow}>
                <View style={styles.signInBadge}>
                  <LinearGradient
                    colors={gradients.blueTint}
                    start={{ x: 0.5, y: 0 }}
                    end={{ x: 0.5, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <UserIcon size={19} color={colors.blue700} strokeWidth={1.6} />
                </View>
                <View style={styles.signInTexts}>
                  <Text style={styles.signInTitle}>{t('auth.signInTitle')}</Text>
                  <Text style={styles.signInSub}>{t('auth.signUpSubtitle')}</Text>
                </View>
              </View>
              <PrimaryButton title={t('auth.signInCta')} onPress={onSignIn} height={46} />
            </Card>
          </Rise>
        )}

        {/* journey card — 2e */}
        <View style={styles.journeyWrap}>
          <View style={styles.journeyCard}>
            <LinearGradient
              colors={gradients.card}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            {/* border-top 2.5px gold */}
            <View pointerEvents="none" style={styles.journeyTopBar} />

            <View style={styles.journeyHeader}>
              <JourneyAvatar />
              <View style={styles.journeyTitles}>
                <Text style={styles.journeyTitle}>{t('profile.journey')}</Text>
                <Text style={styles.journeySub}>{t('profile.memberSince', { date: memberSince })}</Text>
              </View>
            </View>

            {/* gold hairline divider — strong at the RTL reading start */}
            <LinearGradient
              colors={[rgba(colors.gold600, 0.35), rgba(colors.gold600, 0.05)]}
              start={{ x: 1, y: 0 }}
              end={{ x: 0, y: 0 }}
              style={styles.journeyDivider}
            />

            <JourneyRow
              Icon={BookIcon}
              label={t('settings.nusach')}
              value={t(NUSACH_KEY[nusach])}
              delay={200}
            />
            <JourneyRow
              Icon={PinIcon}
              label={t('settings.location')}
              value={t(`cities.${location.key}`)}
              delay={450}
            />
            <JourneyRow
              Icon={StarOfDavidIcon}
              label={t('profile.connectionLevel')}
              value={connectionLevel ? t(CONNECTION_KEY[connectionLevel]) : '—'}
              delay={700}
            />
            <JourneyRow
              Icon={BellIcon}
              label={t('reminders.title')}
              value={`${activeReminders} ${t('home.active')}`}
              delay={950}
            />

            {/* personalized progress — 92% */}
            <Rise delay={1200} style={styles.progressBlock}>
              <View style={styles.progressLabels}>
                <Text style={styles.progressLabel}>{t('onboarding.personalized')}</Text>
                <Text style={styles.progressPct}>92%</Text>
              </View>
              <View style={styles.progressTrack}>
                <LinearGradient
                  colors={gradients.goldBar}
                  start={{ x: 1, y: 0 }}
                  end={{ x: 0, y: 0 }}
                  style={styles.progressFill}
                />
              </View>
            </Rise>
          </View>

          {/* floating gold sparkles (outside the clipped card) */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.sparkleTop,
              {
                opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.88] }),
                transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }],
              },
            ]}
          >
            <SparkleFilled size={22} color={colors.gold500} />
          </Animated.View>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.sparkleBottom,
              {
                transform: [{ translateY: float.interpolate({ inputRange: [0, 1], outputRange: [0, 7] }) }],
              },
            ]}
          >
            <SparkleFilled size={13} color={rgba(colors.gold600, 0.5)} />
          </Animated.View>
        </View>

        {/* stats — 3 tiles */}
        <Rise delay={100} style={styles.statsRow}>
          {DEMO_STATS.map((stat) => (
            <Card key={stat.labelKey} style={styles.statCard} contentStyle={styles.statContent}>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{t(stat.labelKey)}</Text>
            </Card>
          ))}
        </Rise>

        {/* goals — gold-tint chips */}
        {goals.length > 0 && (
          <Rise delay={200} style={styles.section}>
            <Text style={styles.sectionLabel}>{t('profile.goals')}</Text>
            <View style={styles.chipsWrap}>
              {goals.map((goal) => (
                <View key={goal} style={styles.chip}>
                  <LinearGradient
                    colors={GOLD_TINT}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <View pointerEvents="none" style={styles.chipInset} />
                  <Text style={styles.chipText}>{t(GOAL_KEY[goal])}</Text>
                </View>
              ))}
            </View>
          </Rise>
        )}

        {/* edit details → Quiz */}
        <Rise delay={300}>
          <Card contentStyle={styles.editContent}>
            <Pressable
              onPress={onEditDetails}
              style={({ pressed }) => [styles.editRow, pressed && { opacity: 0.7 }]}
            >
              <View style={styles.editBadge}>
                <LinearGradient
                  colors={gradients.blueTint}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <UserIcon size={16} color={colors.blue700} strokeWidth={1.6} />
              </View>
              <Text style={styles.editTitle}>{t('profile.editDetails')}</Text>
              <ChevronLeftIcon size={14} color={CHEVRON_GREY} strokeWidth={2} />
            </Pressable>
          </Card>
        </Rise>
      </ScrollView>
    </Screen>
  );
};

/* ---------------------------------------------------------------- styles --- */

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: {
    paddingTop: 4,
    paddingHorizontal: spacing.screenX,
    paddingBottom: 30,
    gap: 16,
  },

  /* sign-in prompt */
  signInContent: {
    padding: 18,
    gap: 14,
  },
  signInRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  signInBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  signInTexts: { flex: 1, gap: 2 },
  signInTitle: {
    fontFamily: fonts.heeboBold,
    fontSize: 15.5,
    color: colors.ink,
    textAlign: 'right',
  },
  signInSub: {
    fontFamily: fonts.heebo,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.muted2,
    textAlign: 'right',
  },

  /* journey card — 2e: radius 24, padding 20, gap 14, gold-tinted border */
  journeyWrap: {
    borderRadius: 24,
    backgroundColor: colors.card,
    // 2e: 0 4px 10px rgba(15,42,74,.07), 0 28px 60px rgba(15,42,74,.18)
    shadowColor: colors.blue700,
    shadowOffset: { width: 0, height: 28 },
    shadowOpacity: 0.18,
    shadowRadius: 30,
    elevation: 9,
  },
  journeyCard: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: rgba(colors.gold600, 0.25),
    overflow: 'hidden',
    padding: 20,
    gap: 14,
  },
  journeyTopBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2.5,
    backgroundColor: colors.gold500,
  },
  journeyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarShadow: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.blue800,
    // 2e: 0 8px 18px rgba(15,42,74,.3)
    shadowColor: colors.blue700,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 9,
    elevation: 6,
  },
  avatarIcon: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInset: {
    position: 'absolute',
    top: 0,
    left: 8,
    right: 8,
    height: 1,
    borderRadius: 1,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  journeyTitles: { flex: 1, gap: 1 },
  journeyTitle: {
    fontFamily: fonts.david,
    fontSize: 16.5,
    color: colors.ink,
    textAlign: 'right',
  },
  journeySub: {
    fontFamily: fonts.heeboLight,
    fontSize: 12,
    color: colors.muted2,
    textAlign: 'right',
  },
  journeyDivider: { height: 1 },

  journeyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  rowBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  rowTexts: { flex: 1 },
  rowLabel: {
    fontFamily: fonts.heebo,
    fontSize: 11,
    color: colors.muted3,
    textAlign: 'right',
  },
  rowValue: {
    fontFamily: fonts.heeboBold,
    fontSize: 14,
    color: colors.ink,
    textAlign: 'right',
  },
  goldCheck: {
    width: 19,
    height: 19,
    borderRadius: 9.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  progressBlock: { gap: 6, marginTop: 2 },
  progressLabels: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  progressLabel: {
    fontFamily: fonts.heeboSemi,
    fontSize: 11.5,
    color: colors.gold800,
  },
  progressPct: {
    fontFamily: fonts.heeboBold,
    fontSize: 11.5,
    color: colors.gold800,
  },
  progressTrack: {
    height: 5,
    borderRadius: radii.chip,
    backgroundColor: PROGRESS_TRACK,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  progressFill: {
    width: '92%',
    height: '100%',
    borderRadius: radii.chip,
  },

  sparkleTop: {
    position: 'absolute',
    top: -13,
    left: 24,
  },
  sparkleBottom: {
    position: 'absolute',
    bottom: 34,
    right: -18,
  },

  /* stats tiles */
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: { flex: 1 },
  statContent: {
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    fontFamily: fonts.frank,
    fontSize: 26,
    lineHeight: 32,
    color: colors.ink,
    textAlign: 'center',
  },
  statLabel: {
    fontFamily: fonts.heebo,
    fontSize: 11.5,
    color: colors.muted2,
    textAlign: 'center',
  },

  /* goals chips */
  section: { gap: 9 },
  sectionLabel: {
    fontFamily: fonts.heeboBold,
    fontSize: 13,
    color: colors.muted2,
    letterSpacing: 0.26,
    textAlign: 'right',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderRadius: radii.chip,
    paddingVertical: 6.5,
    paddingHorizontal: 13,
    overflow: 'hidden',
  },
  chipInset: {
    position: 'absolute',
    top: 0,
    left: 6,
    right: 6,
    height: 1,
    borderRadius: 1,
    backgroundColor: 'rgba(255,255,255,0.6)',
  },
  chipText: {
    fontFamily: fonts.heeboSemi,
    fontSize: 12.5,
    color: colors.gold800,
  },

  /* edit details row */
  editContent: { padding: 0 },
  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 16,
  },
  editBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  editTitle: {
    flex: 1,
    fontFamily: fonts.heeboMedium,
    fontSize: 14.5,
    color: colors.ink,
    textAlign: 'right',
  },
});

export default ProfileScreen;
