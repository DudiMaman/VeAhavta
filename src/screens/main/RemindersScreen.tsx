/**
 * RemindersScreen (2q) — תזכורות. Premium pushed screen (back header).
 * Master dark hero card (gold toggle, swinging bell, breathing gold glow),
 * then 3 group cards — תפילה / שבת וחג / הרגלים יומיים — each with rows:
 * blue-tint icon badge, title + timing subtitle, blue toggle. Rows dim to
 * 50% and disable while the master toggle is off. Any change (debounced
 * ~800ms) requests notification permission and reschedules all local
 * notifications; a gold inline banner appears when permission is denied.
 * Non-premium users get a centered lock state with a gold CTA → Paywall.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import Svg, { Circle, Defs, RadialGradient as SvgRadialGradient, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, gradients, radii, spacing } from '../../constants/theme';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Card } from '../../components/Card';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Toggle } from '../../components/Toggle';
import {
  BellIcon,
  BookIcon,
  CandleIcon,
  ClockIcon,
  LockIcon,
  MoonIcon,
  StarIcon,
  SunIcon,
  type IconProps,
} from '../../components/icons';
import { usePremiumGate } from '../../hooks/usePremiumGate';
import { useLocation } from '../../hooks/useZmanim';
import { useSettingsStore, type ReminderId } from '../../stores/settingsStore';
import {
  requestNotificationPermissions,
  rescheduleAllNotifications,
} from '../../services/notifications';

type Props = NativeStackScreenProps<RootStackParamList, 'Reminders'>;

/* --------------------------------------------------------------- helpers --- */

/** rgba() from a #RRGGBB theme hex — keeps color sources in theme.ts */
const rgba = (hex: string, alpha: number) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
};

/** Warm on-dark text tone — exact value from design 2q (#FAF8F4); not yet a theme token */
const WARM_WHITE = '#FAF8F4';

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

/* ---------------------------------------------------------------- config --- */

interface RowSpec {
  id: ReminderId;
  titleKey: string;
  subKey: string;
  /** subtitle interpolates {{minutes}} from settingsStore offsetMinutes */
  hasMinutes: boolean;
  Icon: React.ComponentType<IconProps>;
}

interface GroupSpec {
  labelKey: string;
  rows: RowSpec[];
}

const GROUPS: GroupSpec[] = [
  {
    labelKey: 'reminders.groupTefila',
    rows: [
      { id: 'shacharit', titleKey: 'reminders.shacharit', subKey: 'reminders.shacharitSub', hasMinutes: true, Icon: SunIcon },
      { id: 'mincha', titleKey: 'reminders.mincha', subKey: 'reminders.minchaSub', hasMinutes: true, Icon: ClockIcon },
      { id: 'arvit', titleKey: 'reminders.arvit', subKey: 'reminders.arvitSub', hasMinutes: false, Icon: MoonIcon },
    ],
  },
  {
    labelKey: 'reminders.groupShabbat',
    rows: [
      { id: 'candles', titleKey: 'reminders.candles', subKey: 'reminders.candlesSub', hasMinutes: true, Icon: CandleIcon },
      { id: 'havdala', titleKey: 'reminders.havdala', subKey: 'reminders.havdalaSub', hasMinutes: false, Icon: StarIcon },
      { id: 'parasha', titleKey: 'reminders.parasha', subKey: 'reminders.parashaSub', hasMinutes: false, Icon: BookIcon },
    ],
  },
  {
    labelKey: 'reminders.groupHabits',
    rows: [
      { id: 'tehilim_daily', titleKey: 'reminders.tehilimDaily', subKey: 'reminders.tehilimDailySub', hasMinutes: false, Icon: BookIcon },
      { id: 'daily_halacha', titleKey: 'reminders.dailyHalacha', subKey: 'reminders.dailyHalachaSub', hasMinutes: false, Icon: BellIcon },
      { id: 'shema_bedtime', titleKey: 'reminders.shemaBedtime', subKey: 'reminders.shemaBedtimeSub', hasMinutes: false, Icon: MoonIcon },
    ],
  },
];

/* ---------------------------------------------------------------- screen --- */

const RemindersScreen = ({ navigation }: Props) => {
  const { t } = useTranslation();
  const { isPremium } = usePremiumGate();
  const location = useLocation();

  const masterEnabled = useSettingsStore((s) => s.masterRemindersEnabled);
  const reminders = useSettingsStore((s) => s.reminders);
  const setMasterReminders = useSettingsStore((s) => s.setMasterReminders);
  const toggleReminder = useSettingsStore((s) => s.toggleReminder);

  const [permissionDenied, setPermissionDenied] = useState(false);

  /* --- animations ------------------------------------------------------- */

  // vbell — swing ±13°, transform-origin 50% 12%, 4s infinite
  const bell = useRef(new Animated.Value(0)).current;
  // vglow — opacity .35 → .85, 5s ease-in-out infinite
  const glow = useRef(new Animated.Value(0)).current;
  // vrise — one-shot entrance for the 3 groups (0.6s, delays .1/.2/.3s)
  const rises = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;

  useEffect(() => {
    const bellLoop = Animated.loop(
      Animated.timing(bell, { toValue: 1, duration: 4000, easing: Easing.linear, useNativeDriver: true })
    );
    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 2500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0, duration: 2500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    bellLoop.start();
    glowLoop.start();
    Animated.stagger(
      100,
      rises.map((v) =>
        Animated.timing(v, {
          toValue: 1,
          duration: 600,
          delay: 100,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        })
      )
    ).start();
    return () => {
      bellLoop.stop();
      glowLoop.stop();
    };
  }, [bell, glow, rises]);

  const bellSwing = bell.interpolate({
    inputRange: [0, 0.08, 0.18, 0.28, 0.38, 0.46, 0.55, 1],
    outputRange: ['0deg', '13deg', '-11deg', '8deg', '-5deg', '2deg', '0deg', '0deg'],
  });
  const glowOpacity = glow.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.85] });

  /* --- notification rescheduling (debounced) ------------------------------ */

  const syncNotifications = useCallback(() => {
    requestNotificationPermissions()
      .then((granted) => {
        setPermissionDenied(!granted);
        if (!granted) return undefined;
        return rescheduleAllNotifications(location, reminders, masterEnabled).then(() => undefined);
      })
      .catch(() => {});
  }, [location, reminders, masterEnabled]);

  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    if (!isPremium) return;
    const timer = setTimeout(syncNotifications, 800);
    return () => clearTimeout(timer);
  }, [isPremium, syncNotifications]);

  const onMasterChange = (value: boolean) => {
    Haptics.selectionAsync().catch(() => {});
    setMasterReminders(value);
  };

  const onRowToggle = (id: ReminderId) => {
    Haptics.selectionAsync().catch(() => {});
    toggleReminder(id);
  };

  /* --- locked state (non-premium) ---------------------------------------- */

  if (!isPremium) {
    return (
      <Screen>
        <ScreenHeader title={t('reminders.title')} subtitle={t('reminders.subtitle')} />
        <View style={styles.lockWrap}>
          <View style={styles.lockCircle}>
            <LinearGradient
              colors={[rgba(colors.gold400, 0.3), rgba(colors.gold600, 0.14)]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <LockIcon size={30} color={colors.gold700} strokeWidth={1.5} />
          </View>
          <Text style={styles.lockTitle}>{t('paywall.lockedTitle')}</Text>
          <Text style={styles.lockSubtitle}>{t('paywall.lockedSubtitle')}</Text>
          <PrimaryButton
            title={t('paywall.upgrade')}
            variant="gold"
            onPress={() => navigation.navigate('Paywall')}
            style={styles.lockButton}
          />
        </View>
      </Screen>
    );
  }

  /* --- main render -------------------------------------------------------- */

  return (
    <Screen>
      <ScreenHeader title={t('reminders.title')} subtitle={t('reminders.subtitle')} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* master card — dark hero gradient, gold toggle */}
        <View style={styles.masterShadow}>
          <View style={styles.masterCard}>
            <LinearGradient
              colors={gradients.heroDark}
              start={{ x: 0.85, y: 0 }}
              end={{ x: 0.15, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            {/* gold glow spot — rgba(210,178,108,.22) → 0 at 70%, vglow 5s */}
            <Animated.View pointerEvents="none" style={[styles.masterGlow, { opacity: glowOpacity }]}>
              <GlowCircle
                id="remindersMasterGlow"
                size={180}
                color={gradients.ctaGold[1]}
                centerOpacity={0.22}
                edgeStop={0.7}
              />
            </Animated.View>
            {/* inset 0 1px 0 rgba(255,255,255,.14) */}
            <View pointerEvents="none" style={styles.masterInset} />
            <View style={styles.masterBadge}>
              <LinearGradient
                colors={[rgba(colors.gold400, 0.3), rgba(colors.gold600, 0.14)]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <View pointerEvents="none" style={styles.masterBadgeInset} />
              {/* swing around the bell's top mount (origin 50% 12%) */}
              <Animated.View
                style={{ transform: [{ translateY: -7 }, { rotate: bellSwing }, { translateY: 7 }] }}
              >
                <BellIcon size={19} color={colors.gold500} strokeWidth={1.6} />
              </Animated.View>
            </View>
            <View style={styles.masterTexts}>
              <Text style={styles.masterTitle}>{t('reminders.master')}</Text>
              <Text style={styles.masterSub}>{t('reminders.masterSub')}</Text>
            </View>
            <Toggle variant="gold" value={masterEnabled} onChange={onMasterChange} />
          </View>
        </View>

        {/* inline permission banner */}
        {permissionDenied && (
          <View style={styles.banner}>
            <LinearGradient
              colors={[rgba(colors.gold400, 0.3), rgba(colors.gold600, 0.14)]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <BellIcon size={16} color={colors.gold700} strokeWidth={1.7} />
            <Text style={styles.bannerText}>{t('reminders.permissionNeeded')}</Text>
            <Pressable
              onPress={syncNotifications}
              style={({ pressed }) => [styles.bannerButton, pressed && { opacity: 0.85 }]}
              hitSlop={6}
            >
              <LinearGradient
                colors={gradients.ctaGold}
                locations={gradients.ctaGoldLocations}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0.9 }}
                style={StyleSheet.absoluteFill}
              />
              <Text style={styles.bannerButtonText}>{t('reminders.allow')}</Text>
            </Pressable>
          </View>
        )}

        {/* 3 group cards — staggered vrise entrance */}
        {GROUPS.map((group, gi) => (
          <Animated.View
            key={group.labelKey}
            style={[
              styles.group,
              {
                opacity: rises[gi],
                transform: [
                  { translateY: rises[gi].interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
                ],
              },
            ]}
          >
            <Text style={styles.groupLabel}>{t(group.labelKey)}</Text>
            <Card contentStyle={styles.groupContent}>
              {group.rows.map((row, ri) => (
                <View key={row.id}>
                  {ri > 0 && <View style={styles.divider} />}
                  <View style={styles.row}>
                    <View style={[styles.rowMain, !masterEnabled && styles.rowDimmed]}>
                      <View style={styles.rowBadge}>
                        <LinearGradient
                          colors={gradients.blueTint}
                          start={{ x: 0.5, y: 0 }}
                          end={{ x: 0.5, y: 1 }}
                          style={StyleSheet.absoluteFill}
                        />
                        <row.Icon size={17} color={colors.blue700} strokeWidth={1.6} />
                      </View>
                      <View style={styles.rowTexts}>
                        <Text style={styles.rowTitle}>{t(row.titleKey)}</Text>
                        <Text style={styles.rowSub}>
                          {row.hasMinutes
                            ? t(row.subKey, { minutes: reminders[row.id].offsetMinutes })
                            : t(row.subKey)}
                        </Text>
                      </View>
                    </View>
                    <Toggle
                      value={reminders[row.id].enabled}
                      onChange={() => onRowToggle(row.id)}
                      disabled={!masterEnabled}
                    />
                  </View>
                </View>
              ))}
            </Card>
          </Animated.View>
        ))}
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

  /* master dark card — 2q: radius 18, padding 16/18, row gap 13 */
  masterShadow: {
    borderRadius: radii.card,
    backgroundColor: colors.blue800,
    // 2q: 0 3px 8px rgba(15,42,74,.15), 0 20px 42px rgba(15,42,74,.32)
    shadowColor: colors.blue700,
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.32,
    shadowRadius: 21,
    elevation: 8,
  },
  masterCard: {
    borderRadius: radii.card,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  masterGlow: {
    position: 'absolute',
    top: -50,
    left: -30,
    width: 180,
    height: 180,
  },
  masterInset: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  masterBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  masterBadgeInset: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  masterTexts: { flex: 1, gap: 1 },
  masterTitle: {
    fontFamily: fonts.heeboBold,
    fontSize: 15,
    color: WARM_WHITE,
    textAlign: 'right',
  },
  masterSub: {
    fontFamily: fonts.heebo,
    fontSize: 12,
    color: rgba(WARM_WHITE, 0.6),
    textAlign: 'right',
  },

  /* permission banner */
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: rgba(colors.gold600, 0.35),
    overflow: 'hidden',
  },
  bannerText: {
    flex: 1,
    fontFamily: fonts.heeboMedium,
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.gold800,
    textAlign: 'right',
  },
  bannerButton: {
    height: 32,
    paddingHorizontal: 13,
    borderRadius: radii.chip,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  bannerButtonText: {
    fontFamily: fonts.heeboSemi,
    fontSize: 12.5,
    color: colors.blue800,
  },

  /* group sections — label 13/700 muted2, card of rows */
  group: { gap: 9 },
  groupLabel: {
    fontFamily: fonts.heeboBold,
    fontSize: 13,
    color: colors.muted2,
    letterSpacing: 0.26,
    textAlign: 'right',
  },
  groupContent: { padding: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowDimmed: { opacity: 0.5 },
  rowBadge: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  rowTexts: { flex: 1, gap: 1 },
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
  divider: {
    height: 1,
    backgroundColor: colors.divider,
  },

  /* locked (non-premium) state */
  lockWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 36,
    paddingBottom: 60,
  },
  lockCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 18,
  },
  lockTitle: {
    fontFamily: fonts.frank,
    fontSize: 21,
    lineHeight: 28,
    color: colors.ink,
    textAlign: 'center',
  },
  lockSubtitle: {
    fontFamily: fonts.heebo,
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 6,
  },
  lockButton: {
    alignSelf: 'stretch',
    marginTop: 26,
  },
});

export default RemindersScreen;
