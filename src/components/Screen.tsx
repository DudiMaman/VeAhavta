/**
 * Screen — standard light warm-white gradient background wrapper.
 * Use variant="dark" for the deep-blue hero screens (splash/paywall).
 */
import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { gradients } from '../constants/theme';

interface ScreenProps {
  children: React.ReactNode;
  variant?: 'light' | 'dark';
  style?: ViewStyle;
}

export const Screen = ({ children, variant = 'light', style }: ScreenProps) => (
  <View style={styles.root}>
    <LinearGradient
      colors={variant === 'light' ? gradients.screenBg : gradients.splash}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={StyleSheet.absoluteFill}
    />
    <View style={[styles.content, style]}>{children}</View>
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flex: 1 },
});
