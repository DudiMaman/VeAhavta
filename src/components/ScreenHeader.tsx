/**
 * ScreenHeader — pushed-screen header: back chevron (points RIGHT in RTL),
 * Frank Ruhl title, optional trailing element.
 */
import React from 'react';
import { I18nManager, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, spacing } from '../constants/theme';
import { ChevronLeftIcon, ChevronRightIcon } from './icons';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  trailing?: React.ReactNode;
  onBack?: () => void;
}

export const ScreenHeader = ({ title, subtitle, trailing, onBack }: ScreenHeaderProps) => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  // Back must point toward the pop direction: right in RTL, left in LTR.
  const BackChevron = I18nManager.isRTL ? ChevronRightIcon : ChevronLeftIcon;
  const textAlign = I18nManager.isRTL ? ('right' as const) : ('left' as const);

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 18) + 8 }]}>
      <View style={styles.row}>
        <Pressable
          onPress={onBack ?? (() => navigation.goBack())}
          style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
          hitSlop={10}
        >
          <BackChevron size={22} color={colors.ink} />
        </Pressable>
        <View style={styles.titles}>
          <Text style={[styles.title, { textAlign }]}>{title}</Text>
          {subtitle ? <Text style={[styles.subtitle, { textAlign }]}>{subtitle}</Text> : null}
        </View>
        <View style={styles.trailing}>{trailing}</View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.screenX,
    paddingBottom: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  titles: { flex: 1 },
  title: {
    fontFamily: fonts.frank,
    fontSize: 22,
    color: colors.ink,
    textAlign: 'right',
  },
  subtitle: {
    fontFamily: fonts.heebo,
    fontSize: 12.5,
    color: colors.muted2,
    textAlign: 'right',
    marginTop: 1,
  },
  trailing: { minWidth: 40, alignItems: 'flex-end' },
});
