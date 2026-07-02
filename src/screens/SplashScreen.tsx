/**
 * SplashScreen (design 2a) — deep-blue radial background with gold glow spots,
 * two counter-rotating gold rings around a pulsing Star-of-David emblem,
 * gold-gradient wordmark, tagline and a sweeping gold loading bar.
 * After ~2.6s replaces itself with Main (onboarding done) or Onboarding.
 */
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../navigation/types';
import { Screen } from '../components/Screen';
import { GoldGradientText } from '../components/GoldGradientText';
import { StarOfDavidIcon } from '../components/icons';
import { colors, fonts, gradients } from '../constants/theme';
import { useUserStore } from '../stores/userStore';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

/** The design's rgba(210,178,108,*) glow gold — the ctaGold mid stop token. */
const GLOW_GOLD = gradients.ctaGold[1];

const SPLASH_DURATION_MS = 2600;

/** absoluteFillObject replacement (removed from RN 0.86 typings). */
const absFill = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const;

/** 0→1→0 looping value (ease-in-out) for glow / pulse / drift / bar sweeps. */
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

/** Continuous rotation ('vspin' / 'vspinr'). */
const useSpin = (duration: number, reverse = false) => {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(value, {
        toValue: 1,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [value, duration]);
  return value.interpolate({
    inputRange: [0, 1],
    outputRange: reverse ? ['0deg', '-360deg'] : ['0deg', '360deg'],
  });
};

/** Soft radial glow circle (SVG radial gradient fading to transparent). */
const RadialSpot = ({
  size,
  color,
  centerOpacity,
  edgeStop = 0.7,
  id,
}: {
  size: number;
  color: string;
  centerOpacity: number;
  edgeStop?: number;
  id: string;
}) => (
  <Svg width={size} height={size}>
    <Defs>
      <RadialGradient id={id} cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor={color} stopOpacity={centerOpacity} />
        <Stop offset={String(edgeStop)} stopColor={color} stopOpacity={0} />
      </RadialGradient>
    </Defs>
    <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
  </Svg>
);

export default function SplashScreen({ navigation }: Props) {
  const { t } = useTranslation();

  const glow = useLoop(5000); // vglow 5s
  const drift = useLoop(11000); // vdrift 11s
  const pulse = useLoop(6000); // vpulse 6s
  const bar = useLoop(3400); // vbar 1.7s alternate
  const spinOuter = useSpin(44000);
  const spinInner = useSpin(60000, true);

  useEffect(() => {
    const timer = setTimeout(() => {
      const done = useUserStore.getState().onboardingCompleted;
      navigation.replace(done ? 'Main' : 'Onboarding');
    }, SPLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <Screen variant="dark" style={styles.content}>
      {/* top gold glow (vglow) */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.topGlow,
          { opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.85] }) },
        ]}
      >
        <RadialSpot id="splashTopGlow" size={460} color={GLOW_GOLD} centerOpacity={0.2} edgeStop={0.66} />
      </Animated.View>

      {/* bottom-left blue drift spot (vdrift) */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.bottomGlow,
          {
            transform: [
              { translateX: drift.interpolate({ inputRange: [0, 1], outputRange: [0, 12] }) },
              { translateY: drift.interpolate({ inputRange: [0, 1], outputRange: [0, 9] }) },
            ],
          },
        ]}
      >
        <RadialSpot id="splashBottomGlow" size={380} color={colors.blue500b} centerOpacity={0.55} />
      </Animated.View>

      <View style={styles.center}>
        <View style={styles.emblem}>
          {/* outer ring — faint circle with a brighter top arc, 44s spin */}
          <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: spinOuter }] }]}>
            <Svg width={150} height={150}>
              <Circle cx={75} cy={75} r={74.5} stroke={GLOW_GOLD} strokeOpacity={0.28} strokeWidth={1} fill="none" />
              <Path
                d="M22.32 22.32 A74.5 74.5 0 0 1 127.68 22.32"
                stroke={GLOW_GOLD}
                strokeOpacity={0.6}
                strokeWidth={1}
                strokeLinecap="round"
                fill="none"
              />
            </Svg>
          </Animated.View>

          {/* inner dashed ring — 60s reverse spin */}
          <Animated.View style={[styles.innerRing, { transform: [{ rotate: spinInner }] }]}>
            <Svg width={124} height={124}>
              <Circle
                cx={62}
                cy={62}
                r={61.5}
                stroke={GLOW_GOLD}
                strokeOpacity={0.35}
                strokeWidth={1}
                strokeDasharray="3 5.5"
                fill="none"
              />
            </Svg>
          </Animated.View>

          {/* pulsing emblem circle with the Star of David */}
          <Animated.View
            style={[
              styles.emblemCircle,
              {
                transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }],
                opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.88] }),
              },
            ]}
          >
            <View style={styles.emblemBg}>
              <Svg width={100} height={100}>
                <Defs>
                  <RadialGradient id="emblemGrad" cx="38%" cy="30%" r="72%">
                    <Stop offset="0" stopColor={GLOW_GOLD} stopOpacity={0.16} />
                    <Stop offset="1" stopColor={GLOW_GOLD} stopOpacity={0.04} />
                  </RadialGradient>
                </Defs>
                <Circle cx={50} cy={50} r={50} fill="url(#emblemGrad)" />
              </Svg>
              {/* inset top highlight (glass feel) */}
              <View style={styles.emblemHighlight} />
            </View>
            <StarOfDavidIcon size={52} color={colors.gold500} strokeWidth={1.1} />
          </Animated.View>
        </View>

        <View style={styles.wordmark}>
          <GoldGradientText text={t('common.appName')} fontSize={52} width={320} letterSpacing={1} />
        </View>
        <Text style={styles.tagline}>{t('common.tagline')}</Text>
      </View>

      {/* loading bar */}
      <View style={styles.barTrack}>
        <Animated.View
          style={[
            styles.barFill,
            { transform: [{ translateX: bar.interpolate({ inputRange: [0, 1], outputRange: [58, -58] }) }] },
          ]}
        >
          <LinearGradient
            colors={gradients.goldBar}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  topGlow: {
    position: 'absolute',
    top: -120,
    alignSelf: 'center',
  },
  bottomGlow: {
    position: 'absolute',
    bottom: -180,
    end: -100,
  },
  center: {
    alignItems: 'center',
    marginTop: -40,
  },
  emblem: {
    width: 150,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerRing: {
    position: 'absolute',
    top: 13,
    left: 13,
  },
  emblemCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: `${GLOW_GOLD}66`, // rgba(210,178,108,0.4) ring per design
    // design: 0 18px 44px rgba(0,0,0,0.4)
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.4,
    shadowRadius: 22,
    elevation: 10,
  },
  emblemBg: {
    ...absFill,
    borderRadius: 50,
    overflow: 'hidden',
  },
  emblemHighlight: {
    position: 'absolute',
    top: 1,
    alignSelf: 'center',
    width: 56,
    height: 1,
    borderRadius: 1,
    backgroundColor: colors.white,
    opacity: 0.12,
  },
  wordmark: {
    marginTop: 30,
    alignItems: 'center',
  },
  tagline: {
    marginTop: 12,
    fontFamily: fonts.heeboLight,
    fontSize: 15,
    letterSpacing: 1.2,
    color: colors.bgTop, // design: rgba(250,248,244,0.72)
    opacity: 0.72,
    textAlign: 'center',
  },
  barTrack: {
    position: 'absolute',
    bottom: 96,
    alignSelf: 'center',
    width: 72,
    height: 3,
    borderRadius: 99,
    backgroundColor: `${colors.white}1A`, // rgba(255,255,255,0.1)
    overflow: 'hidden',
  },
  barFill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 16,
    width: 40,
    borderRadius: 99,
    overflow: 'hidden',
  },
});
