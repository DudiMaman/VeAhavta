/**
 * PrimaryButton — the blue-gradient CTA (56px, radius 18, diagonal gradient,
 * multi-layer shadow + shimmer sweep) and the gold Paywall variant.
 */
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts, gradients, layout, radii, shadows } from '../constants/theme';
import { Shimmer } from './Shimmer';

interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'blue' | 'gold';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  height?: number;
}

export const PrimaryButton = ({
  title,
  onPress,
  variant = 'blue',
  loading = false,
  disabled = false,
  style,
  height = layout.buttonHeight,
}: PrimaryButtonProps) => {
  const [width, setWidth] = useState(0);
  const gold = variant === 'gold';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={({ pressed }) => [
        styles.container,
        gold ? shadows.ctaGold : shadows.buttonBlue,
        { height, opacity: disabled ? 0.6 : pressed ? 0.92 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] },
        style,
      ]}
    >
      <LinearGradient
        colors={gold ? gradients.ctaGold : gradients.ctaBlue}
        locations={gold ? gradients.ctaGoldLocations : gradients.ctaBlueLocations}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0.9 }}
        style={StyleSheet.absoluteFill}
      />
      {/* inset top highlight for the glass feel */}
      <View style={[styles.insetHighlight, { backgroundColor: gold ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.18)' }]} />
      {width > 0 && !disabled && <Shimmer width={width} opacity={gold ? 0.3 : 0.16} />}
      {loading ? (
        <ActivityIndicator color={gold ? colors.blue800 : colors.white} />
      ) : (
        <Text style={[styles.title, { color: gold ? colors.blue800 : colors.white }]}>{title}</Text>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: radii.buttonLg,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  insetHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
  },
  title: {
    fontFamily: fonts.heeboSemi,
    fontSize: 16,
  },
});
