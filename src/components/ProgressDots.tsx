/**
 * ProgressDots — onboarding pagination: 6px dots, active dot elongated to 22px
 * with the blue gradient.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients } from '../constants/theme';

interface ProgressDotsProps {
  total: number;
  current: number;
}

export const ProgressDots = ({ total, current }: ProgressDotsProps) => (
  <View style={styles.row}>
    {Array.from({ length: total }, (_, i) =>
      i === current ? (
        <View key={i} style={styles.activeWrap}>
          <LinearGradient
            colors={gradients.primaryButton}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </View>
      ) : (
        <View key={i} style={styles.dot} />
      )
    )}
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 99, backgroundColor: colors.dotInactive },
  activeWrap: { width: 22, height: 6, borderRadius: 99, overflow: 'hidden' },
});
