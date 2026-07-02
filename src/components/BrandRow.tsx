/**
 * BrandRow — inline logo (Star of David) + wordmark, used on onboarding headers.
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../constants/theme';
import { StarOfDavidIcon } from './icons';

interface BrandRowProps {
  size?: number;
  color?: string;
}

export const BrandRow = ({ size = 18, color = colors.blue700 }: BrandRowProps) => (
  <View style={styles.row}>
    <StarOfDavidIcon size={size + 2} color={colors.gold600} strokeWidth={1.4} />
    <Text style={[styles.wordmark, { fontSize: size, color }]}>וְאָהַבְתָ</Text>
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wordmark: { fontFamily: fonts.david },
});
