/**
 * SelectableCard — quiz/settings option card.
 * Selected state per spec: 2px #0F2A4A border + Blue Tint background + check circle.
 * Multi-select uses a square 7px-radius checkbox instead of the circle.
 */
import React from 'react';
import { I18nManager, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts, gradients, radii, shadows } from '../constants/theme';
import { CheckIcon } from './icons';

interface SelectableCardProps {
  label: string;
  sublabel?: string;
  selected: boolean;
  onPress: () => void;
  multiSelect?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
  center?: boolean;
}

export const SelectableCard = ({
  label,
  sublabel,
  selected,
  onPress,
  multiSelect = false,
  icon,
  style,
  center = false,
}: SelectableCardProps) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [
      styles.container,
      shadows.card,
      selected && styles.selected,
      pressed && { transform: [{ scale: 0.985 }] },
      style,
    ]}
  >
    <LinearGradient
      colors={selected ? gradients.blueTint : gradients.card}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={[StyleSheet.absoluteFill, { borderRadius: radii.card - (selected ? 2 : 1) }]}
    />
    <View style={[styles.inner, center && { flexDirection: 'column', justifyContent: 'center', gap: 10 }]}>
      {icon && <View style={center ? undefined : styles.icon}>{icon}</View>}
      <View style={[styles.texts, center && { alignItems: 'center' }]}>
        <Text style={[styles.label, center && { textAlign: 'center' }]}>{label}</Text>
        {sublabel ? <Text style={[styles.sublabel, center && { textAlign: 'center' }]}>{sublabel}</Text> : null}
      </View>
      <View
        style={[
          multiSelect ? styles.checkbox : styles.checkCircle,
          selected ? styles.checkOn : styles.checkOff,
          center && styles.checkFloating,
        ]}
      >
        {selected && <CheckIcon size={13} color={colors.white} strokeWidth={2.6} />}
      </View>
    </View>
  </Pressable>
);

const styles = StyleSheet.create({
  container: {
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  selected: {
    borderWidth: 2,
    borderColor: colors.blue700,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  icon: { marginEnd: 2 },
  texts: { flex: 1, gap: 2 },
  label: {
    fontFamily: fonts.heeboSemi,
    fontSize: 15.5,
    color: colors.ink,
    textAlign: I18nManager.isRTL ? 'right' : 'left',
  },
  sublabel: {
    fontFamily: fonts.heebo,
    fontSize: 12.5,
    color: colors.muted2,
    textAlign: I18nManager.isRTL ? 'right' : 'left',
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.blue700 },
  checkOff: { borderWidth: 1.5, borderColor: colors.border2, backgroundColor: colors.white },
  checkFloating: { position: 'absolute', top: 10, left: 10 },
});
