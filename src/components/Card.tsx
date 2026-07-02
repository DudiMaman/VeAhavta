/**
 * Card — the standard light card: white→warm gradient, 1px warm border,
 * near+far shadow (spec "כרטיס רגיל"/"כרטיס מודגש").
 */
import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients, radii, shadows } from '../constants/theme';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
  emphasized?: boolean;
  /** parchment = "תוכן יומי" card, blueTint = selected/badge background */
  variant?: 'default' | 'parchment' | 'blueTint';
  radius?: number;
}

export const Card = ({
  children,
  style,
  contentStyle,
  emphasized = false,
  variant = 'default',
  radius = radii.card,
}: CardProps) => {
  const palette =
    variant === 'parchment' ? gradients.parchment : variant === 'blueTint' ? gradients.blueTint : gradients.card;
  return (
    <View
      style={[
        styles.container,
        emphasized ? shadows.cardStrong : shadows.card,
        { borderRadius: radius },
        style,
      ]}
    >
      <LinearGradient
        colors={palette}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
      />
      <View style={[styles.content, contentStyle]}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  content: {
    padding: 16,
  },
});
