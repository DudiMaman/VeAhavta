/**
 * Custom bottom tab bar — 5 tabs, active tab in Deep Blue with a gold dot
 * underneath (design 2m). Warm-white surface with a hairline top border.
 */
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useTranslation } from 'react-i18next';
import { colors, fonts } from '../constants/theme';
import { BookIcon, CalendarIcon, CandleIcon, GearIcon, HomeIcon } from '../components/icons';

const TAB_META: Record<string, { labelKey: string; Icon: typeof HomeIcon }> = {
  Home: { labelKey: 'tabs.home', Icon: HomeIcon },
  Zmanim: { labelKey: 'tabs.zmanim', Icon: CalendarIcon },
  Shabbat: { labelKey: 'tabs.shabbat', Icon: CandleIcon },
  DailyContent: { labelKey: 'tabs.content', Icon: BookIcon },
  Settings: { labelKey: 'tabs.settings', Icon: GearIcon },
};

export const TabBar = ({ state, navigation }: BottomTabBarProps) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {state.routes.map((route, index) => {
        const meta = TAB_META[route.name];
        if (!meta) return null;
        const focused = state.index === index;
        const color = focused ? colors.blue700 : colors.muted3;
        const { Icon } = meta;
        return (
          <Pressable
            key={route.key}
            style={styles.tab}
            onPress={() => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
            }}
          >
            <Icon size={23} color={color} strokeWidth={focused ? 1.8 : 1.5} />
            <Text style={[styles.label, { color, fontFamily: focused ? fonts.heeboSemi : fonts.heebo }]}>
              {t(meta.labelKey)}
            </Text>
            <View style={[styles.dot, { opacity: focused ? 1 : 0 }]} />
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: 'rgba(252,250,246,0.98)',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 10,
    paddingHorizontal: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  label: {
    fontSize: 10.5,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.gold600,
    marginTop: 1,
  },
});
