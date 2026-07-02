/**
 * OnboardingScreen (designs 2b–2e) — the four value pages:
 *  1. Zmanim — blue-tint circle, dashed spinning ring, pulsing sun, 4 floating time chips
 *  2. Reminders — gold bell (ping + swing) above a looping push-notification feed
 *  3. Daily content — floating stack of cards with the "הלכה יומית" front card
 *  4. Personal — "המסע היהודי שלי" summary card with staggered rows and gold sparkles
 * Header: BrandRow (right) + skip (left, → Quiz). Bottom: ProgressDots, David Libre
 * title, light subtitle, primary CTA. Page switches: RTL crossfade + slide.
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Polygon, RadialGradient, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { Screen } from '../../components/Screen';
import { BrandRow } from '../../components/BrandRow';
import { ProgressDots } from '../../components/ProgressDots';
import { PrimaryButton } from '../../components/PrimaryButton';
import {
  BellIcon,
  BookIcon,
  CheckIcon,
  ChevronLeftIcon,
  PinIcon,
  StarOfDavidIcon,
  SunIcon,
} from '../../components/icons';
import { colors, fonts, gradients, radii, shadows, spacing, typography } from '../../constants/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

/** The design's rgba(210,178,108,*) glow gold — the ctaGold mid stop token. */
const GLOW_GOLD = gradients.ctaGold[1];

/** absoluteFillObject replacement (removed from RN 0.86 typings). */
const absFill = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const;

/* ------------------------------------------------------------------ */
/* Animation helpers                                                    */
/* ------------------------------------------------------------------ */

/** 0→1→0 looping value with ease-in-out (glow / pulse / drift). */
const useLoop = (duration: number) => {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(value, {
          toValue: 1,
          duration: duration / 2,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(value, {
          toValue: 0,
          duration: duration / 2,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [value, duration]);
  return value;
};

/** 0→1 sawtooth loop with linear time (keyframe-style choreographies). */
const useTimeline = (duration: number, easing = Easing.linear) => {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(value, { toValue: 1, duration, easing, useNativeDriver: true })
    );
    loop.start();
    return () => loop.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, duration]);
  return value;
};

/** Continuous slow rotation ('vspin' / 'vspinr'). */
const useSpin = (duration: number, reverse = false) => {
  const value = useTimeline(duration);
  return value.interpolate({
    inputRange: [0, 1],
    outputRange: reverse ? ['0deg', '-360deg'] : ['0deg', '360deg'],
  });
};

/** Gentle vertical float (vfloat: −9px / vfloat2: +7px), optional delay. */
const Float = ({
  amplitude,
  duration,
  delay = 0,
  style,
  children,
}: {
  amplitude: number;
  duration: number;
  delay?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) => {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(value, {
          toValue: 1,
          duration: duration / 2,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(value, {
          toValue: 0,
          duration: duration / 2,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const timer = setTimeout(() => loop.start(), delay);
    return () => {
      clearTimeout(timer);
      loop.stop();
    };
  }, [value, duration, delay]);
  return (
    <Animated.View
      style={[
        style,
        { transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [0, amplitude] }) }] },
      ]}
    >
      {children}
    </Animated.View>
  );
};

/** One-shot staggered entrance (vrise): translateY 16→0 + fade, on mount. */
const Rise = ({
  delay = 0,
  duration = 600,
  style,
  children,
}: {
  delay?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) => {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const anim = Animated.timing(value, {
      toValue: 1,
      duration,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [value, delay, duration]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: value,
          transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};

/** Soft radial spot (SVG radial gradient fading to transparent). */
const RadialSpot = ({
  size,
  centerOpacity,
  id,
  color = GLOW_GOLD,
}: {
  size: number;
  centerOpacity: number;
  id: string;
  color?: string;
}) => (
  <Svg width={size} height={size}>
    <Defs>
      <RadialGradient id={id} cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor={color} stopOpacity={centerOpacity} />
        <Stop offset="0.7" stopColor={color} stopOpacity={0} />
      </RadialGradient>
    </Defs>
    <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
  </Svg>
);

/** Breathing gold glow spot (vglow: opacity .35→.85). */
const GlowSpot = ({
  size,
  duration,
  centerOpacity,
  id,
  style,
}: {
  size: number;
  duration: number;
  centerOpacity: number;
  id: string;
  style?: StyleProp<ViewStyle>;
}) => {
  const value = useLoop(duration);
  return (
    <Animated.View
      pointerEvents="none"
      style={[style, { opacity: value.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.85] }) }]}
    >
      <RadialSpot id={id} size={size} centerOpacity={centerOpacity} />
    </Animated.View>
  );
};

/** Four-point gold sparkle (filled polygon per design 2e). */
const Sparkle = ({ size, color }: { size: number; color: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Polygon points="12,2 14.4,9.6 22,12 14.4,14.4 12,22 9.6,14.4 2,12 9.6,9.6" fill={color} />
  </Svg>
);

/* ------------------------------------------------------------------ */
/* Page 1 — Zmanim (2b)                                                */
/* ------------------------------------------------------------------ */

const TimeChip = ({ label, time, dark = false }: { label: string; time: string; dark?: boolean }) => (
  <View style={[chip.outer, dark ? chip.outerDark : null, dark ? shadows.buttonBlue : shadows.floatChip]}>
    <View style={chip.inner}>
      <LinearGradient
        colors={dark ? gradients.primaryButton : gradients.card}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Text style={[chip.label, dark && chip.labelDark]}>{label}</Text>
      <Text style={[chip.time, dark && chip.timeDark]}>{time}</Text>
    </View>
  </View>
);

const chip = StyleSheet.create({
  outer: { borderRadius: 13, backgroundColor: colors.white },
  outerDark: { backgroundColor: colors.blue700 },
  inner: {
    borderRadius: 13,
    overflow: 'hidden',
    paddingVertical: 8,
    paddingHorizontal: 13,
    gap: 1,
    alignItems: 'flex-start',
  },
  label: { fontFamily: fonts.heeboMedium, fontSize: 10.5, color: colors.muted2, textAlign: 'right' },
  labelDark: { color: `${colors.white}A6` }, // rgba(255,255,255,0.65)
  time: { fontFamily: fonts.heeboBold, fontSize: 15, color: colors.blue700, textAlign: 'right' },
  timeDark: { color: colors.white },
});

const ZmanimVisual = () => {
  const { t } = useTranslation();
  const ringSpin = useSpin(70000);
  const pulse = useLoop(5500);
  const drift = useLoop(10000);

  return (
    <View style={z.area}>
      {/* drifting warm glow behind the circle (vdrift) */}
      <Animated.View
        pointerEvents="none"
        style={[
          z.drift,
          {
            transform: [
              { translateX: drift.interpolate({ inputRange: [0, 1], outputRange: [0, 12] }) },
              { translateY: drift.interpolate({ inputRange: [0, 1], outputRange: [0, 9] }) },
            ],
          },
        ]}
      >
        <RadialSpot id="zmanimDrift" size={260} centerOpacity={0.14} />
      </Animated.View>

      <View style={[z.circle, shadows.cardStrong]}>
        <View style={z.circleBg}>
          <LinearGradient
            colors={gradients.blueTint}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        </View>

        {/* dashed slow-spinning ring */}
        <Animated.View style={[z.ring, { transform: [{ rotate: ringSpin }] }]}>
          <Svg width={190} height={190}>
            <Circle
              cx={95}
              cy={95}
              r={94}
              stroke={colors.blue700}
              strokeOpacity={0.2}
              strokeWidth={1}
              strokeDasharray="4 6"
              fill="none"
            />
          </Svg>
        </Animated.View>

        {/* pulsing sun disc */}
        <Animated.View
          style={[
            z.sun,
            shadows.floatChip,
            {
              transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }],
              opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.88] }),
            },
          ]}
        >
          <View style={z.sunBg}>
            <LinearGradient
              colors={gradients.card}
              start={{ x: 0.2, y: 0 }}
              end={{ x: 0.8, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          </View>
          <SunIcon size={44} color={colors.gold600} strokeWidth={1.7} />
        </Animated.View>

        {/* floating time chips — offsets per design 2b */}
        <Float amplitude={-9} duration={5500} style={[z.chipPos, { top: 6, start: -26 }]}>
          <TimeChip label={t('zmanim.alot')} time="04:12" />
        </Float>
        <Float amplitude={7} duration={6500} style={[z.chipPos, { top: 96, end: -40 }]}>
          <TimeChip label={t('zmanim.sofShma')} time="09:13" />
        </Float>
        <Float amplitude={-9} duration={7000} delay={800} style={[z.chipPos, { bottom: 34, start: -34 }]}>
          <TimeChip label={t('zmanim.sunset')} time="19:47" dark />
        </Float>
        <Float amplitude={7} duration={5000} delay={400} style={[z.chipPos, { bottom: -8, end: 6 }]}>
          <TimeChip label={t('zmanim.tzeit')} time="20:19" />
        </Float>
      </View>
    </View>
  );
};

const z = StyleSheet.create({
  area: { alignItems: 'center', justifyContent: 'center' },
  drift: { position: 'absolute', top: -30, start: -70 },
  circle: {
    width: 290,
    height: 290,
    borderRadius: 145,
    backgroundColor: colors.blueTintBottom,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleBg: { ...absFill, borderRadius: 145, overflow: 'hidden' },
  ring: { position: 'absolute' },
  sun: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sunBg: { ...absFill, borderRadius: 48, overflow: 'hidden' },
  chipPos: { position: 'absolute' },
});

/* ------------------------------------------------------------------ */
/* Page 2 — Reminders (2c)                                             */
/* ------------------------------------------------------------------ */

/**
 * vnfA–D keyframes from the design (6s loop): each card drops in from the top,
 * then steps down a 76px slot as the next one enters, and fades away.
 */
const NOTIF_KEYFRAMES: { tIn: number[]; tOut: number[]; oIn: number[] }[] = [
  {
    tIn: [0, 0.03, 0.08, 0.25, 0.29, 0.46, 0.5, 0.67, 0.71, 0.88, 0.95, 1],
    tOut: [-26, -26, 0, 0, 76, 76, 152, 152, 228, 228, 238, 238],
    oIn: [0, 0.03, 0.08, 0.88, 0.95, 1],
  },
  {
    tIn: [0, 0.25, 0.3, 0.46, 0.5, 0.67, 0.71, 0.88, 0.95, 1],
    tOut: [-26, -26, 0, 0, 76, 76, 152, 152, 162, 162],
    oIn: [0, 0.25, 0.3, 0.88, 0.95, 1],
  },
  {
    tIn: [0, 0.46, 0.51, 0.67, 0.71, 0.88, 0.95, 1],
    tOut: [-26, -26, 0, 0, 76, 76, 86, 86],
    oIn: [0, 0.46, 0.51, 0.88, 0.95, 1],
  },
  {
    tIn: [0, 0.67, 0.72, 0.88, 0.95, 1],
    tOut: [-26, -26, 0, 0, 10, 10],
    oIn: [0, 0.67, 0.72, 0.88, 0.95, 1],
  },
];
const NOTIF_OPACITY_OUT = [0, 0, 1, 1, 0, 0];

const NotifCard = ({ body }: { body: string }) => {
  const { t } = useTranslation();
  return (
    <View style={[nf.outer, shadows.floatChip]}>
      <View style={nf.inner}>
        <LinearGradient
          colors={gradients.card}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={nf.appIcon}>
          <LinearGradient
            colors={gradients.primaryButton}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.8, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <StarOfDavidIcon size={17} color={colors.gold500} strokeWidth={1.5} />
        </View>
        <View style={nf.textCol}>
          <View style={nf.topRow}>
            <Text style={nf.brand}>{t('common.appName')}</Text>
            <Text style={nf.now}>{t('onboarding.now')}</Text>
          </View>
          <Text style={nf.body}>{body}</Text>
        </View>
      </View>
    </View>
  );
};

const nf = StyleSheet.create({
  outer: {
    borderRadius: 17,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: `${colors.blue700}0F`, // rgba(15,42,74,0.06)
  },
  inner: {
    borderRadius: 16,
    overflow: 'hidden',
    paddingVertical: 11,
    paddingHorizontal: 14,
    flexDirection: 'row',
    gap: 11,
    alignItems: 'flex-start',
  },
  appIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: { flex: 1, gap: 1 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  brand: { fontFamily: fonts.david, fontSize: 13, color: colors.ink },
  now: { fontFamily: fonts.heebo, fontSize: 10.5, color: colors.muted3 },
  body: { fontFamily: fonts.heebo, fontSize: 12.5, lineHeight: 18, color: colors.body, textAlign: 'right' },
});

const RemindersVisual = () => {
  const { t } = useTranslation();
  const ping = useTimeline(2600, Easing.out(Easing.ease));
  const swing = useTimeline(3400);
  const feed = useTimeline(6000);

  const bodies = [
    t('onboarding.notifMincha'),
    t('onboarding.notifCandles'),
    t('onboarding.notifTehilim'),
    t('onboarding.notifArvit'),
  ];

  // vbell: ±13° swing around the top of the bell, settling by 55%
  const bellRotate = swing.interpolate({
    inputRange: [0, 0.08, 0.18, 0.28, 0.38, 0.46, 0.55, 1],
    outputRange: ['0deg', '13deg', '-11deg', '8deg', '-5deg', '2deg', '0deg', '0deg'],
  });

  return (
    <View style={r.area}>
      <GlowSpot id="remindersGlow" size={340} duration={5000} centerOpacity={0.16} style={r.glow} />

      <View style={r.bellBox}>
        {/* expanding ping ring */}
        <Animated.View
          style={[
            r.pingRing,
            {
              transform: [{ scale: ping.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1.7] }) }],
              opacity: ping.interpolate({ inputRange: [0, 1], outputRange: [0.65, 0] }),
            },
          ]}
        />
        <View style={[r.bellCircle, shadows.ctaGold]}>
          <View style={r.bellCircleBg}>
            <LinearGradient
              colors={gradients.goldBadge}
              locations={gradients.goldBadgeLocations}
              start={{ x: 0.25, y: 0 }}
              end={{ x: 0.8, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          </View>
          <Animated.View
            style={{ transform: [{ translateY: -15 }, { rotate: bellRotate }, { translateY: 15 }] }}
          >
            <BellIcon size={40} color={colors.white} strokeWidth={1.7} />
          </Animated.View>
        </View>
      </View>

      {/* live push-notification feed (vnfA–D choreography) */}
      <View style={r.feed}>
        {NOTIF_KEYFRAMES.map((kf, i) => (
          <Animated.View
            key={i}
            style={[
              r.slot,
              {
                opacity: feed.interpolate({ inputRange: kf.oIn, outputRange: NOTIF_OPACITY_OUT }),
                transform: [{ translateY: feed.interpolate({ inputRange: kf.tIn, outputRange: kf.tOut }) }],
              },
            ]}
          >
            <NotifCard body={bodies[i]} />
          </Animated.View>
        ))}
      </View>
    </View>
  );
};

const r = StyleSheet.create({
  area: { alignItems: 'center', gap: 13 },
  glow: { position: 'absolute', top: -20, alignSelf: 'center' },
  bellBox: { width: 104, height: 104, alignItems: 'center', justifyContent: 'center' },
  pingRing: {
    ...absFill,
    borderRadius: 52,
    borderWidth: 1.5,
    borderColor: `${colors.gold600}80`, // rgba(194,161,91,0.5)
  },
  bellCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.gold600,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellCircleBg: { ...absFill, borderRadius: 44, overflow: 'hidden' },
  feed: { width: 314, height: 294 },
  slot: { position: 'absolute', top: 0, left: 0, right: 0 },
});

/* ------------------------------------------------------------------ */
/* Page 3 — Daily content (2d)                                         */
/* ------------------------------------------------------------------ */

const SKELETON_WIDTHS = ['100%', '92%', '96%', '64%'] as const;

const ContentVisual = () => {
  const { t } = useTranslation();
  return (
    <View style={cv.area}>
      <GlowSpot id="contentGlow" size={340} duration={6000} centerOpacity={0.13} style={cv.glow} />

      <Float amplitude={-9} duration={7000}>
        <View style={cv.stack}>
          {/* back cards */}
          <View style={[cv.backCard, cv.backBeige, shadows.card]} />
          <View style={[cv.backCard, cv.backBlue, shadows.card]} />

          {/* front card — הלכה יומית */}
          <View style={[cv.front, shadows.cardStrong]}>
            <View style={cv.frontInner}>
              <LinearGradient
                colors={gradients.card}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={cv.tagRow}>
                <View style={cv.badge}>
                  <LinearGradient
                    colors={[`${colors.gold400}47`, `${colors.gold600}29`]} // gold tint token
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <Text style={cv.badgeText}>{t('onboarding.dailyHalacha')}</Text>
                </View>
                {/* i18n key missing — reported */}
                <Text style={cv.readTime}>{t('onboarding.readingTime')}</Text>
              </View>
              {/* i18n key missing — reported */}
              <Text style={cv.cardTitle}>{t('onboarding.halachaCardTitle')}</Text>
              <View style={cv.lines}>
                {SKELETON_WIDTHS.map((w, i) => (
                  <View key={i} style={[cv.line, { width: w }]}>
                    <LinearGradient
                      colors={[colors.border, colors.divider]}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={StyleSheet.absoluteFill}
                    />
                  </View>
                ))}
              </View>
              <View style={cv.footer}>
                <Text style={cv.footerText}>{t('content.readNow')}</Text>
                <ChevronLeftIcon size={14} color={colors.blue700} strokeWidth={2} />
              </View>
            </View>
          </View>

          {/* floating pills */}
          <Float amplitude={7} duration={5000} style={[cv.pillPos, { top: -16, end: -22 }]}>
            <View style={[cv.darkPill, shadows.floatChip]}>
              <LinearGradient
                colors={gradients.primaryButton}
                start={{ x: 0.2, y: 0 }}
                end={{ x: 0.8, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              {/* i18n key missing — reported */}
              <Text style={cv.darkPillText}>{t('onboarding.customOfDay')}</Text>
            </View>
          </Float>
          <Float amplitude={-9} duration={6000} delay={500} style={[cv.pillPos, { bottom: -10, start: -26 }]}>
            <View style={[cv.goldPill, shadows.card]}>
              <LinearGradient
                colors={gradients.card}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              {/* i18n key missing — reported */}
              <Text style={cv.goldPillText}>תהילים היומי</Text>
            </View>
          </Float>
        </View>
      </Float>
    </View>
  );
};

const cv = StyleSheet.create({
  area: { alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute' },
  stack: { width: 250, height: 320 },
  backCard: { position: 'absolute', left: 0, right: 0, borderRadius: radii.cardLg },
  backBeige: { top: 14, height: 280, backgroundColor: colors.border, transform: [{ rotate: '7deg' }] },
  backBlue: { top: 8, height: 288, backgroundColor: colors.blueTintBottom, transform: [{ rotate: '-6deg' }] },
  front: {
    ...absFill,
    borderRadius: radii.cardLg,
    backgroundColor: colors.white,
  },
  frontInner: {
    flex: 1,
    borderRadius: radii.cardLg,
    overflow: 'hidden',
    borderTopWidth: 2.5,
    borderTopColor: colors.gold500,
    paddingVertical: 24,
    paddingHorizontal: 22,
    gap: 14,
  },
  tagRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: { borderRadius: 99, overflow: 'hidden', paddingVertical: 4, paddingHorizontal: 11 },
  badgeText: { fontFamily: fonts.heeboBold, fontSize: 11.5, color: colors.gold800 },
  readTime: { fontFamily: fonts.heebo, fontSize: 11.5, color: colors.muted3 },
  cardTitle: {
    fontFamily: fonts.frank,
    fontSize: 21,
    lineHeight: 28,
    color: colors.ink,
    textAlign: 'right',
  },
  lines: { gap: 9, marginTop: 2 },
  line: { height: 9, borderRadius: 99, overflow: 'hidden' },
  footer: { marginTop: 'auto', flexDirection: 'row', alignItems: 'center', gap: 6 },
  footerText: { fontFamily: fonts.heeboSemi, fontSize: 13.5, color: colors.blue700 },
  pillPos: { position: 'absolute' },
  darkPill: {
    borderRadius: 99,
    overflow: 'hidden',
    backgroundColor: colors.blue700,
    paddingVertical: 7,
    paddingHorizontal: 14,
  },
  darkPillText: { fontFamily: fonts.heeboSemi, fontSize: 12, color: colors.white },
  goldPill: {
    borderRadius: 99,
    overflow: 'hidden',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: `${colors.gold600}59`, // rgba(194,161,91,0.35)
    paddingVertical: 7,
    paddingHorizontal: 14,
  },
  goldPillText: { fontFamily: fonts.heeboSemi, fontSize: 12, color: colors.gold800 },
});

/* ------------------------------------------------------------------ */
/* Page 4 — Personal journey (2e)                                      */
/* ------------------------------------------------------------------ */

const JourneyRow = ({
  icon,
  label,
  value,
  delay,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  delay: number;
}) => (
  <Rise delay={delay} style={jv.row}>
    <View style={jv.rowIcon}>
      <LinearGradient
        colors={gradients.blueTint}
        start={{ x: 0.3, y: 0 }}
        end={{ x: 0.7, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {icon}
    </View>
    <View style={jv.rowText}>
      <Text style={jv.rowLabel}>{label}</Text>
      <Text style={jv.rowValue}>{value}</Text>
    </View>
    <View style={jv.check}>
      <LinearGradient
        colors={[`${colors.gold400}66`, `${colors.gold600}33`]} // gold tint token
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <CheckIcon size={10} color={colors.gold800} strokeWidth={2.8} />
    </View>
  </Rise>
);

const JourneyVisual = () => {
  const { t } = useTranslation();
  const pulse = useLoop(4000);

  return (
    <View style={jv.area}>
      <GlowSpot id="journeyGlow" size={360} duration={5500} centerOpacity={0.12} style={jv.glow} />

      <Float amplitude={-9} duration={7000}>
        <View style={[jv.cardOuter, shadows.cardStrong]}>
          <View style={jv.cardInner}>
            <LinearGradient
              colors={gradients.card}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={StyleSheet.absoluteFill}
            />

            {/* header — avatar + title */}
            <View style={jv.header}>
              <View style={[jv.avatar, shadows.floatChip]}>
                <View style={jv.avatarBg}>
                  <LinearGradient
                    colors={gradients.heroDark}
                    start={{ x: 0.36, y: 0.1 }}
                    end={{ x: 0.85, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                </View>
                <StarOfDavidIcon size={22} color={colors.gold500} strokeWidth={1.3} />
              </View>
              <View style={jv.headerText}>
                <Text style={jv.headerTitle}>{t('onboarding.myJourney')}</Text>
                {/* i18n key missing — reported */}
                <Text style={jv.headerSub}>{t('onboarding.builtForYou')}</Text>
              </View>
            </View>

            <LinearGradient
              colors={[`${colors.gold600}59`, `${colors.gold600}0D`]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={jv.divider}
            />

            <JourneyRow
              icon={<BookIcon size={15} color={colors.blue700} strokeWidth={1.5} />}
              label={t('settings.nusach')}
              value={t('onboarding.journeyNusach')}
              delay={200}
            />
            <JourneyRow
              icon={<PinIcon size={15} color={colors.blue700} strokeWidth={1.5} />}
              label={t('settings.location')}
              value={t('onboarding.journeyCity')}
              delay={450}
            />
            <JourneyRow
              icon={<StarOfDavidIcon size={15} color={colors.blue700} strokeWidth={1.5} />}
              /* i18n key missing — reported */
              label={t('onboarding.journeyLevelLabel')}
              value={t('onboarding.journeyLevel')}
              delay={700}
            />
            <JourneyRow
              icon={<BellIcon size={15} color={colors.blue700} strokeWidth={1.5} />}
              label={t('reminders.title')}
              value={t('onboarding.journeyReminders')}
              delay={950}
            />

            {/* personalization progress */}
            <Rise delay={1200} style={jv.progress}>
              <View style={jv.progressLabels}>
                <Text style={jv.progressLabel}>{t('onboarding.personalized')}</Text>
                <Text style={jv.progressPct}>92%</Text>
              </View>
              <View style={jv.track}>
                <View style={jv.fill}>
                  <LinearGradient
                    colors={gradients.goldBar}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={StyleSheet.absoluteFill}
                  />
                </View>
              </View>
            </Rise>
          </View>

          {/* floating gold sparkles */}
          <Animated.View
            style={[
              jv.sparkleBig,
              { transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }] },
            ]}
          >
            <Sparkle size={22} color={colors.gold500} />
          </Animated.View>
          <Float amplitude={7} duration={5000} delay={500} style={jv.sparkleSmall}>
            <Sparkle size={13} color={`${colors.gold600}80`} />
          </Float>
        </View>
      </Float>
    </View>
  );
};

const jv = StyleSheet.create({
  area: { alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute' },
  cardOuter: {
    width: 292,
    borderRadius: 24,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: `${colors.gold600}40`, // rgba(194,161,91,0.25)
  },
  cardInner: {
    borderRadius: 23,
    overflow: 'hidden',
    borderTopWidth: 2.5,
    borderTopColor: colors.gold500,
    padding: 20,
    gap: 14,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.blue700,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBg: { ...absFill, borderRadius: 23, overflow: 'hidden' },
  headerText: { gap: 1, flex: 1 },
  headerTitle: { fontFamily: fonts.david, fontSize: 16.5, color: colors.ink, textAlign: 'right' },
  headerSub: { fontFamily: fonts.heeboLight, fontSize: 12, color: colors.muted2, textAlign: 'right' },
  divider: { height: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { flex: 1 },
  rowLabel: { fontFamily: fonts.heebo, fontSize: 11, color: colors.muted3, textAlign: 'right' },
  rowValue: { fontFamily: fonts.heeboBold, fontSize: 14, color: colors.ink, textAlign: 'right' },
  check: {
    width: 19,
    height: 19,
    borderRadius: 9.5,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progress: { gap: 6, marginTop: 2 },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  progressLabel: { fontFamily: fonts.heeboSemi, fontSize: 11.5, color: colors.gold800 },
  progressPct: { fontFamily: fonts.heeboBold, fontSize: 11.5, color: colors.gold800 },
  track: { height: 5, borderRadius: 99, backgroundColor: colors.divider, overflow: 'hidden' },
  fill: { width: '92%', height: '100%', borderRadius: 99, overflow: 'hidden' },
  sparkleBig: { position: 'absolute', top: -13, end: 24 },
  sparkleSmall: { position: 'absolute', bottom: 34, start: -26 },
});

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

const PAGES = [ZmanimVisual, RemindersVisual, ContentVisual, JourneyVisual] as const;
const PAGE_COUNT = PAGES.length;

export default function OnboardingScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const [page, setPage] = useState(0);
  const fade = useRef(new Animated.Value(1)).current;
  const slide = useRef(new Animated.Value(0)).current;
  const transitioning = useRef(false);

  const goNext = () => {
    if (transitioning.current) return;
    if (page === PAGE_COUNT - 1) {
      navigation.navigate('Quiz');
      return;
    }
    transitioning.current = true;
    // RTL forward: outgoing page exits to the right, next enters from the left
    Animated.parallel([
      Animated.timing(fade, { toValue: 0, duration: 170, easing: Easing.in(Easing.ease), useNativeDriver: true }),
      Animated.timing(slide, { toValue: 28, duration: 170, easing: Easing.in(Easing.ease), useNativeDriver: true }),
    ]).start(() => {
      setPage((p) => Math.min(p + 1, PAGE_COUNT - 1));
      slide.setValue(-28);
      Animated.parallel([
        Animated.timing(fade, { toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(slide, { toValue: 0, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start(() => {
        transitioning.current = false;
      });
    });
  };

  const Visual = PAGES[page];
  const isLast = page === PAGE_COUNT - 1;

  return (
    <Screen style={styles.content}>
      {/* header: brand (right) + skip (left) */}
      <View style={styles.header}>
        <BrandRow />
        <Pressable onPress={() => navigation.navigate('Quiz')} hitSlop={12}>
          <Text style={styles.skip}>{t('common.skip')}</Text>
        </Pressable>
      </View>

      {/* center visual */}
      <Animated.View style={[styles.visualArea, { opacity: fade, transform: [{ translateX: slide }] }]}>
        <Visual />
      </Animated.View>

      {/* bottom block */}
      <Rise duration={700} style={styles.bottom}>
        <ProgressDots total={PAGE_COUNT} current={page} />
        <Animated.View style={[styles.textBlock, { opacity: fade, transform: [{ translateX: slide }] }]}>
          <Text style={styles.title}>{t(`onboarding.screen${page + 1}Title`)}</Text>
          <Text style={styles.subtitle}>{t(`onboarding.screen${page + 1}Subtitle`)}</Text>
        </Animated.View>
        <PrimaryButton
          title={isLast ? t('common.letsStart') : t('common.continue')}
          onPress={goNext}
          height={isLast ? 54 : 56}
          style={isLast ? styles.buttonLast : styles.button}
        />
      </Rise>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { overflow: 'hidden' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.safeTop + 8,
    paddingHorizontal: spacing.screenX,
    zIndex: 2,
  },
  skip: { fontFamily: fonts.heeboMedium, fontSize: 14, color: colors.muted2 },
  visualArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bottom: { paddingHorizontal: 28, paddingBottom: 58, gap: 14 },
  textBlock: { gap: 14 },
  title: { ...typography.onboardingTitle, textAlign: 'right' },
  subtitle: {
    fontFamily: fonts.heeboLight,
    fontSize: 15,
    lineHeight: 24,
    color: colors.muted,
    maxWidth: 300,
    textAlign: 'right',
  },
  button: { marginTop: 6 },
  buttonLast: { marginTop: 6, borderRadius: radii.button },
});
