/**
 * SettingsScreen (2r) — הגדרות.
 * Profile card (blue radial avatar + gold David Libre initial, premium/free badge,
 * → Profile), then three grouped cards of settings rows (34px blue-tint icon badge,
 * title, muted current value, forward chevron pointing LEFT in RTL):
 *   · העדפות — nusach (tap cycles the 3 nusachim), location, notifications (premium-gated)
 *   · תצוגה — language, display mode (inline light/dark segment)
 *   · מנוי — manage subscription, restore purchases, privacy, sign in/out
 * Footer: small Star of David + version. Groups rise in staggered (vrise .6s / .1s).
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { MainTabsParamList, RootStackParamList } from '../../navigation/types';
import { colors, fonts, gradients, radii, spacing } from '../../constants/theme';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import {
  BellIcon,
  BookIcon,
  ChevronLeftIcon,
  CrownIcon,
  GlobeIcon,
  LockIcon,
  LogoutIcon,
  MoonIcon,
  PinIcon,
  StarOfDavidIcon,
  UserIcon,
} from '../../components/icons';
import { useUserStore, JERUSALEM, type Nusach } from '../../stores/userStore';
import { useSubscriptionStore } from '../../stores/subscriptionStore';
import { useSettingsStore, type ThemeMode } from '../../stores/settingsStore';
import { subscriptionProvider } from '../../services/subscription';
import { usePremiumGate } from '../../hooks/usePremiumGate';
import { languageDisplayName } from '../../i18n';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabsParamList, 'Settings'>,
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

/** Gold tint pill/badge: rgba(224,193,118,.3) → rgba(194,161,91,.14) (spec Gold Tint) */
const GOLD_TINT = [rgba(colors.gold400, 0.3), rgba(colors.gold600, 0.14)] as const;
// Exact 2r value not covered by theme tokens:
const SEGMENT_TRACK = '#EDE8DC'; // display-mode segmented-control warm track

const NUSACH_CYCLE: Nusach[] = ['ashkenaz', 'sefard', 'edot_hamizrach'];

const NUSACH_LABEL_KEY: Record<Nusach, string> = {
  ashkenaz: 'settings.nusachAshkenaz',
  sefard: 'settings.nusachSefard',
  edot_hamizrach: 'settings.nusachEdot',
};

/* --------------------------------------------------------- local icons --- */

/** שחזור רכישות — arrow down into a tray (exact 2r stroke path) */
const RestoreIcon = ({ size = 16, color = colors.blue700, strokeWidth = 1.6 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M12 4v9M8.5 9.5L12 13l3.5-3.5M5 16v3h14v-3"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/* ------------------------------------------------------- micro pieces --- */

/** One-shot rise-in (vrise: translateY 16 → 0 + fade, .6s ease-out, .1s steps) */
const RiseIn = ({ index, children }: { index: number; children: React.ReactNode }) => {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 600,
      delay: 100 * (index + 1),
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

/** 54px avatar — radial-gradient(circle at 36% 28%, #22497A, #123156 55%, #0C2340) */
const AVATAR = 54;
const Avatar = ({ initial }: { initial: string }) => (
  <View style={styles.avatar}>
    <Svg width={AVATAR} height={AVATAR} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="avGrad" cx="36%" cy="28%" r="90%">
          <Stop offset="0" stopColor={colors.blue500b} />
          <Stop offset="0.55" stopColor={colors.blue600} />
          <Stop offset="1" stopColor={colors.blue800} />
        </RadialGradient>
      </Defs>
      <Circle cx={AVATAR / 2} cy={AVATAR / 2} r={AVATAR / 2} fill="url(#avGrad)" />
      {/* inset top highlight approximation */}
      <Circle
        cx={AVATAR / 2}
        cy={AVATAR / 2}
        r={AVATAR / 2 - 0.75}
        fill="none"
        stroke={rgba(colors.white, 0.18)}
        strokeWidth={1.2}
      />
    </Svg>
    <Text style={styles.avatarInitial}>{initial}</Text>
  </View>
);

/** One settings row: 34px icon badge · title · muted value · forward chevron (LEFT) */
interface RowProps {
  icon: React.ReactNode;
  title: string;
  value?: string;
  valueStyle?: 'muted' | 'gold';
  titleStyle?: 'default' | 'muted';
  badge?: 'blue' | 'gold' | 'muted';
  chevron?: boolean;
  first?: boolean;
  trailing?: React.ReactNode;
  onPress?: () => void;
}

const SettingsRow = ({
  icon,
  title,
  value,
  valueStyle = 'muted',
  titleStyle = 'default',
  badge = 'blue',
  chevron = true,
  first = false,
  trailing,
  onPress,
}: RowProps) => (
  <Pressable
    disabled={!onPress}
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={title}
    style={({ pressed }) => [styles.row, !first && styles.rowDivider, pressed && styles.rowPressed]}
  >
    <View style={styles.iconBadge}>
      {badge === 'muted' ? (
        <View style={[StyleSheet.absoluteFill, styles.iconBadgeMuted]} />
      ) : (
        <LinearGradient
          colors={badge === 'gold' ? GOLD_TINT : gradients.blueTint}
          start={{ x: 0.3, y: 0 }}
          end={{ x: 0.7, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: 10 }]}
        />
      )}
      {icon}
    </View>
    <Text style={[styles.rowTitle, titleStyle === 'muted' && styles.rowTitleMuted]} numberOfLines={1}>
      {title}
    </Text>
    {value !== undefined && (
      <Text style={valueStyle === 'gold' ? styles.rowValueGold : styles.rowValue} numberOfLines={1}>
        {value}
      </Text>
    )}
    {trailing}
    {chevron && <ChevronLeftIcon size={14} color={colors.muted3} strokeWidth={2} />}
  </Pressable>
);

/* ---------------------------------------------------------------- screen --- */

const SettingsScreen = ({ navigation }: Props) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { isPremium, gate } = usePremiumGate();

  const user = useUserStore((s) => s.user);
  const nusach = useUserStore((s) => s.nusach);
  const setNusach = useUserStore((s) => s.setNusach);
  const location = useUserStore((s) => s.location);
  const signOut = useUserStore((s) => s.signOut);

  const status = useSubscriptionStore((s) => s.status);

  const language = useSettingsStore((s) => s.language);
  const themeMode = useSettingsStore((s) => s.themeMode);
  const setThemeMode = useSettingsStore((s) => s.setThemeMode);
  const reminders = useSettingsStore((s) => s.reminders);
  const masterReminders = useSettingsStore((s) => s.masterRemindersEnabled);

  const [restoring, setRestoring] = useState(false);

  const city = location ?? JERUSALEM;
  const activeReminders = masterReminders
    ? Object.values(reminders).filter((r) => r.enabled).length
    : 0;

  const planKey =
    status === 'yearly'
      ? 'settings.planYearly'
      : status === 'monthly'
        ? 'settings.planMonthly'
        : 'settings.planTrial';

  const cycleNusach = () => {
    Haptics.selectionAsync();
    const next = NUSACH_CYCLE[(NUSACH_CYCLE.indexOf(nusach) + 1) % NUSACH_CYCLE.length];
    setNusach(next);
  };

  const onThemeMode = (mode: ThemeMode) => {
    if (mode === themeMode) return;
    Haptics.selectionAsync();
    // Persist-only for now: a visual dark theme is future work — the stored
    // value will drive theming once the dark palette lands.
    setThemeMode(mode);
  };

  const onRestore = async () => {
    if (restoring) return;
    setRestoring(true);
    try {
      const result = await subscriptionProvider.restorePurchases();
      Alert.alert(
        t('settings.restorePurchase'),
        result.success ? t('paywall.restoreSuccess') : t('paywall.restoreEmpty')
      );
    } finally {
      setRestoring(false);
    }
  };

  const onSignOut = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    signOut();
  };

  return (
    <Screen>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: Math.max(insets.top + 10, spacing.safeTop) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* --- title --- */}
        <View style={styles.titleBlock}>
          <Text style={styles.title}>{t('settings.title')}</Text>
        </View>

        {/* --- profile card → Profile --- */}
        <Pressable
          onPress={() => navigation.navigate('Profile')}
          accessibilityRole="button"
          accessibilityLabel={t('settings.profile')}
          style={({ pressed }) => [styles.profileWrap, pressed && { opacity: 0.85 }]}
        >
          <Card radius={20} emphasized contentStyle={styles.profileContent}>
            <Avatar initial={user?.name?.[0] ?? 'ד'} />
            <View style={styles.profileInfo}>
              <Text style={styles.profileName} numberOfLines={1}>
                {user?.name ?? t('settings.guest')}
              </Text>
              {isPremium ? (
                <View style={styles.premiumBadge}>
                  <LinearGradient
                    colors={GOLD_TINT}
                    start={{ x: 0.3, y: 0 }}
                    end={{ x: 0.7, y: 1 }}
                    style={[StyleSheet.absoluteFill, { borderRadius: radii.chip }]}
                  />
                  <CrownIcon size={10} color={colors.gold800} strokeWidth={1.8} />
                  <Text style={styles.premiumBadgeText}>
                    {t('settings.premiumBadge', { plan: t(planKey) })}
                  </Text>
                </View>
              ) : (
                <View style={styles.badgeRow}>
                  <View style={styles.freePill}>
                    <Text style={styles.freePillText}>{t('settings.freeBadge')}</Text>
                  </View>
                  <Pressable
                    onPress={() => navigation.navigate('Paywall')}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={t('paywall.upgrade')}
                    style={({ pressed }) => [styles.upgradeChip, pressed && { opacity: 0.75 }]}
                  >
                    <LinearGradient
                      colors={GOLD_TINT}
                      start={{ x: 0.3, y: 0 }}
                      end={{ x: 0.7, y: 1 }}
                      style={[StyleSheet.absoluteFill, { borderRadius: radii.chip }]}
                    />
                    <Text style={styles.upgradeChipText}>{t('paywall.upgrade')}</Text>
                  </Pressable>
                </View>
              )}
            </View>
            <ChevronLeftIcon size={15} color={colors.muted3} strokeWidth={2} />
          </Card>
        </Pressable>

        {/* --- group: העדפות --- */}
        <RiseIn index={0}>
          <View style={styles.group}>
            <Text style={styles.groupLabel}>{t('settings.groupPreferences')}</Text>
            <Card contentStyle={styles.groupContent}>
              <SettingsRow
                first
                icon={<BookIcon size={16} color={colors.blue700} strokeWidth={1.5} />}
                title={t('settings.nusach')}
                value={t(NUSACH_LABEL_KEY[nusach])}
                onPress={cycleNusach}
              />
              <SettingsRow
                icon={<PinIcon size={16} color={colors.blue700} strokeWidth={1.5} />}
                title={t('settings.location')}
                value={t(`cities.${city.key}`, { defaultValue: city.name })}
                onPress={() => navigation.navigate('Location')}
              />
              <SettingsRow
                icon={<BellIcon size={16} color={colors.blue700} strokeWidth={1.5} />}
                title={t('settings.notifications')}
                value={`${activeReminders} ${t('home.active')}`}
                onPress={gate(() => navigation.navigate('Reminders'))}
              />
            </Card>
          </View>
        </RiseIn>

        {/* --- group: תצוגה --- */}
        <RiseIn index={1}>
          <View style={styles.group}>
            <Text style={styles.groupLabel}>{t('settings.groupDisplay')}</Text>
            <Card contentStyle={styles.groupContent}>
              <SettingsRow
                first
                icon={<GlobeIcon size={16} color={colors.blue700} strokeWidth={1.5} />}
                title={t('settings.language')}
                value={languageDisplayName(language)}
                onPress={() => navigation.navigate('LanguageSettings')}
              />
              <SettingsRow
                icon={<MoonIcon size={16} color={colors.blue700} strokeWidth={1.5} />}
                title={t('settings.displayMode')}
                chevron={false}
                trailing={
                  <View style={styles.segTrack}>
                    {(['light', 'dark'] as ThemeMode[]).map((mode) => {
                      const active = themeMode === mode;
                      return (
                        <Pressable
                          key={mode}
                          onPress={() => onThemeMode(mode)}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          style={[styles.segment, active && styles.segmentActive]}
                        >
                          {active && (
                            <LinearGradient
                              colors={gradients.card}
                              start={{ x: 0.5, y: 0 }}
                              end={{ x: 0.5, y: 1 }}
                              style={[StyleSheet.absoluteFill, { borderRadius: 8 }]}
                            />
                          )}
                          <Text style={active ? styles.segmentTextActive : styles.segmentText}>
                            {t(`settings.${mode}`)}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                }
              />
            </Card>
          </View>
        </RiseIn>

        {/* --- group: מנוי + footer --- */}
        <RiseIn index={2}>
          <View style={styles.group}>
            <Text style={styles.groupLabel}>{t('settings.groupSubscription')}</Text>
            <Card contentStyle={styles.groupContent}>
              <SettingsRow
                first
                badge="gold"
                icon={<StarOfDavidIcon size={15} color={colors.gold800} strokeWidth={1.6} />}
                title={t('settings.manageSubscription')}
                value={isPremium ? t('common.premium') : t('common.free')}
                valueStyle={isPremium ? 'gold' : 'muted'}
                onPress={() =>
                  isPremium ? navigation.navigate('PaywallCompare') : navigation.navigate('Paywall')
                }
              />
              <SettingsRow
                icon={<RestoreIcon size={16} color={colors.blue700} strokeWidth={1.6} />}
                title={t('settings.restorePurchase')}
                onPress={onRestore}
              />
              <SettingsRow
                icon={<LockIcon size={16} color={colors.blue700} strokeWidth={1.5} />}
                title={t('settings.privacy')}
                onPress={() => Linking.openURL('https://veahavta.app/privacy')}
              />
              {user ? (
                <SettingsRow
                  badge="muted"
                  titleStyle="muted"
                  chevron={false}
                  icon={<LogoutIcon size={16} color={colors.muted} strokeWidth={1.6} />}
                  title={t('settings.signOut')}
                  onPress={onSignOut}
                />
              ) : (
                <SettingsRow
                  icon={<UserIcon size={16} color={colors.blue700} strokeWidth={1.6} />}
                  title={t('auth.signInCta')}
                  onPress={() => navigation.navigate('SignIn')}
                />
              )}
            </Card>

            {/* --- footer --- */}
            <View style={styles.footer}>
              <StarOfDavidIcon size={12} color={colors.gold600} strokeWidth={1.5} />
              <Text style={styles.footerText}>{t('common.version', { version: '1.0.0' })}</Text>
            </View>
          </View>
        </RiseIn>
      </ScrollView>
    </Screen>
  );
};

export default SettingsScreen;

/* ---------------------------------------------------------------- styles --- */

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  titleBlock: {
    paddingTop: 12,
    paddingHorizontal: spacing.screenX,
  },
  title: {
    fontFamily: fonts.david, // 2r: David Libre 700 28px
    fontSize: 28,
    lineHeight: 36,
    color: colors.ink,
    textAlign: 'right',
  },
  profileWrap: {
    marginTop: 16,
    marginHorizontal: spacing.screenX,
  },
  profileContent: {
    flexDirection: 'row', // RTL: avatar right → info → chevron left
    alignItems: 'center',
    gap: 14,
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    alignItems: 'center',
    justifyContent: 'center',
    // 2r: 0 8px 20px rgba(15,42,74,.3)
    shadowColor: colors.blue700,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  avatarInitial: {
    fontFamily: fonts.david,
    fontSize: 18,
    color: colors.gold500,
  },
  profileInfo: {
    flex: 1,
    gap: 2,
    alignItems: 'flex-start', // logical start = right edge in RTL
  },
  profileName: {
    fontFamily: fonts.heeboBold,
    fontSize: 16,
    color: colors.ink,
    textAlign: 'right',
    alignSelf: 'stretch',
  },
  premiumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: radii.chip,
    paddingVertical: 2.5,
    paddingHorizontal: 10,
    overflow: 'hidden',
  },
  premiumBadgeText: {
    fontFamily: fonts.heeboBold,
    fontSize: 11,
    color: colors.gold800,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  freePill: {
    borderRadius: radii.chip,
    paddingVertical: 2.5,
    paddingHorizontal: 10,
    backgroundColor: colors.divider,
  },
  freePillText: {
    fontFamily: fonts.heeboSemi,
    fontSize: 11,
    color: colors.muted2,
  },
  upgradeChip: {
    borderRadius: radii.chip,
    paddingVertical: 2.5,
    paddingHorizontal: 10,
    overflow: 'hidden',
  },
  upgradeChipText: {
    fontFamily: fonts.heeboBold,
    fontSize: 11,
    color: colors.gold800,
  },
  group: {
    paddingTop: 18,
    paddingHorizontal: spacing.screenX,
    gap: 9,
  },
  groupLabel: {
    fontFamily: fonts.heeboBold,
    fontSize: 13,
    color: colors.muted2,
    textAlign: 'right',
  },
  groupContent: {
    padding: 0,
  },
  row: {
    flexDirection: 'row', // RTL: icon badge right → title → value → chevron left
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 16,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  rowPressed: {
    backgroundColor: colors.divider,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  iconBadgeMuted: {
    borderRadius: 10,
    backgroundColor: colors.divider,
  },
  rowTitle: {
    flex: 1,
    fontFamily: fonts.heeboMedium,
    fontSize: 14.5,
    color: colors.ink,
    textAlign: 'right',
  },
  rowTitleMuted: {
    color: colors.muted,
  },
  rowValue: {
    fontFamily: fonts.heebo,
    fontSize: 13,
    color: colors.muted2,
    maxWidth: 150,
  },
  rowValueGold: {
    fontFamily: fonts.heeboSemi,
    fontSize: 13,
    color: colors.gold800,
  },
  segTrack: {
    flexDirection: 'row', // RTL: "בהיר" renders on the right, like the design
    gap: 4,
    backgroundColor: SEGMENT_TRACK,
    borderRadius: 10,
    padding: 3,
  },
  segment: {
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  segmentActive: {
    backgroundColor: colors.card,
    // 2r: 0 1px 4px rgba(15,42,74,.1)
    shadowColor: colors.blue700,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  segmentText: {
    fontFamily: fonts.heeboMedium,
    fontSize: 12,
    color: colors.muted2,
  },
  segmentTextActive: {
    fontFamily: fonts.heeboBold,
    fontSize: 12,
    color: colors.blue700,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
  },
  footerText: {
    fontFamily: fonts.heebo,
    fontSize: 12,
    color: colors.muted3,
    textAlign: 'center',
  },
});
