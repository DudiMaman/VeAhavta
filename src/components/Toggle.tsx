/**
 * Toggle — 46×27 pill, white 22px knob. Active = blue gradient
 * (gold gradient for the master toggle), off = warm gray #E4DFD3.
 */
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients, layout } from '../constants/theme';

interface ToggleProps {
  value: boolean;
  onChange: (value: boolean) => void;
  variant?: 'blue' | 'gold';
  disabled?: boolean;
}

const TRACK_W = layout.toggleWidth;
const TRACK_H = layout.toggleHeight;
const KNOB = layout.toggleKnob;
const PAD = (TRACK_H - KNOB) / 2;

export const Toggle = ({ value, onChange, variant = 'blue', disabled = false }: ToggleProps) => {
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(anim, { toValue: value ? 1 : 0, duration: 180, useNativeDriver: false }).start();
  }, [value, anim]);

  // The knob is absolutely positioned with PHYSICAL right/left offsets, so the
  // geometry is identical under forced RTL and LTR (Yoga only flips logical
  // start/end and flex alignment — never transforms): rests at the physical
  // right when off, slides to the physical left when on.
  const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [0, -(TRACK_W - KNOB - PAD * 2)] });
  const activeOpacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });

  return (
    <Pressable
      onPress={() => !disabled && onChange(!value)}
      style={[styles.track, disabled && { opacity: 0.5 }]}
      hitSlop={8}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: activeOpacity, borderRadius: 99, overflow: 'hidden' }]}>
        <LinearGradient
          colors={variant === 'gold' ? gradients.goldBadge : gradients.toggleBlue}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <Animated.View style={[styles.knob, { transform: [{ translateX }] }]} />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  track: {
    width: TRACK_W,
    height: TRACK_H,
    borderRadius: 99,
    backgroundColor: colors.toggleOff,
  },
  knob: {
    position: 'absolute',
    top: PAD,
    right: PAD,
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    backgroundColor: colors.white,
    shadowColor: colors.blue700,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
});
