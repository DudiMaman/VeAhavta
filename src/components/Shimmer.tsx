/**
 * Shimmer — the light streak that sweeps across primary CTAs (spec: vshimmer,
 * 2.8–3.4s ease-in-out infinite, 36% width, 105deg skew).
 */
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface ShimmerProps {
  /** Width of the button the shimmer sweeps across */
  width: number;
  duration?: number;
  opacity?: number;
}

export const Shimmer = ({ width, duration = 3400, opacity = 0.16 }: ShimmerProps) => {
  const translate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(translate, {
        toValue: 1,
        duration,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [translate, duration]);

  const stripeWidth = width * 0.36;
  const translateX = translate.interpolate({
    inputRange: [0, 0.55, 1],
    outputRange: [-stripeWidth * 1.6, width + stripeWidth, width + stripeWidth],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { transform: [{ translateX }, { skewX: '-18deg' }], width: stripeWidth },
      ]}
    >
      <LinearGradient
        colors={['rgba(255,255,255,0)', `rgba(255,255,255,${opacity})`, 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
};
