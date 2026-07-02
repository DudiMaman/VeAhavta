/**
 * MitzvotScreen — pushed categories screen for מצוות ומנהגים.
 *
 * No dedicated design chunk — follows the 2r settings-group language (13px
 * bold muted group label above a warm card) and the 2p list-row language.
 * Body: a 2-column grid of category cards (40px tinted icon badge — blue
 * tint per 2r rows, gold tint for the candle/tefila categories per the 2p
 * gold-badge rows — Frank Ruhl title, muted item count). Selecting a card
 * applies the spec selection state (2px blue border + blue-tint background)
 * and expands an animated accordion panel below the grid listing the
 * category's item titles as divider-separated rows (2p rows: 14px semibold
 * ink title, #B7BCC7 forward chevron pointing LEFT). Item rows route
 * through usePremiumGate into MitzvaDetail. Grid rows rise in staggered
 * (vrise 0.6s / 0.1s delays).
 */
import React, { useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, gradients, radii, spacing } from '../../constants/theme';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import { ScreenHeader } from '../../components/ScreenHeader';
import {
  BookIcon,
  CalendarIcon,
  CandleIcon,
  ChevronLeftIcon,
  HomeIcon,
  type IconProps,
} from '../../components/icons';
import { usePremiumGate } from '../../hooks/usePremiumGate';
import { MITZVA_CATEGORIES } from '../../content/mitzvot';
import type { MitzvaCategory, MitzvaItem } from '../../content/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Mitzvot'>;

/* ------------------------------------------------------------- palette --- */

/** rgba() from a #RRGGBB theme hex — keeps color sources in theme.ts */
const rgba = (hex: string, alpha: number) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
};

/** Row-card trailing chevron gray — exact value from design 2p/2r (#B7BCC7); not yet a theme token */
const CHEVRON_GRAY = '#B7BCC7';

/* -------------------------------------------------------------- mapping --- */

/** Category id → localized title key (he.ts mitzvot.*) */
const TITLE_KEYS: Record<string, string> = {
  daily: 'mitzvot.daily',
  shabbat: 'mitzvot.shabbatCustoms',
  holidays: 'mitzvot.holidays',
  kashrut: 'mitzvot.kashrut',
  tefila: 'mitzvot.tefila',
  family: 'mitzvot.family',
};

/* ---------------------------------------------------- local thin icons --- */
/* Icons that exist only on this screen — kashrut (plate + fork) and tefila
 * (siddur with a small spark of light) — matching the 1.4–1.8 stroke SVG
 * language of the design. */

const KashrutIcon = ({ size = 24, color = colors.blue700, strokeWidth = 1.5 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx="14.2" cy="12" r="6.4" fill="none" stroke={color} strokeWidth={strokeWidth} />
    <Circle cx="14.2" cy="12" r="2.9" fill="none" stroke={color} strokeWidth={strokeWidth} />
    <Path
      d="M3.1 4.5v3.1a1.5 1.5 0 0 0 3 0V4.5M4.6 4.5v3.1M4.6 9.1v10.4"
      fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round"
    />
  </Svg>
);

const TefilaIcon = ({ size = 24, color = colors.gold800, strokeWidth = 1.5 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M12 10.2C10.2 8.9 7.8 8.4 5 8.4v11.2c2.8 0 5.2.5 7 1.8 1.8-1.3 4.2-1.8 7-1.8V8.4c-2.8 0-5.2.5-7 1.8z"
      fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round"
    />
    <Path d="M12 10.2v11.2" fill="none" stroke={color} strokeWidth={strokeWidth} />
    <Path
      d="M12 2.4l.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9.9-2z"
      fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round"
    />
  </Svg>
);

const CATEGORY_ICONS: Record<MitzvaCategory['icon'], React.ComponentType<IconProps>> = {
  candle: CandleIcon,
  book: BookIcon,
  calendar: CalendarIcon,
  kashrut: KashrutIcon,
  tefila: TefilaIcon,
  home: HomeIcon,
};

/** Gold-tinted badges (2p gold-badge rows) for the light/prayer categories; blue tint otherwise */
const GOLD_BADGES = new Set<MitzvaCategory['icon']>(['candle', 'tefila']);

/* ------------------------------------------------------ hebrew numerals --- */

const ONES = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'] as const;
const TENS = ['', 'י', 'כ', 'ל'] as const;

/** Small Hebrew index numeral (1..39) for the accordion item rows */
const hebrewIndex = (n: number): string => {
  let s = '';
  if (n === 15) s = 'טו';
  else if (n === 16) s = 'טז';
  else s = TENS[Math.floor(n / 10)] + ONES[n % 10];
  return s.length === 1 ? `${s}׳` : `${s.slice(0, -1)}״${s.slice(-1)}`;
};

/* ------------------------------------------------- local decorative bits --- */

/** One-shot rise-in (vrise: translateY 16 → 0 + fade, 0.6s, staggered delays) */
const RiseIn = ({ delay, children }: { delay: number; children: React.ReactNode }) => {
  const v = useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 600,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [v, delay]);
  return (
    <Animated.View
      style={{
        opacity: v,
        transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
};

/* --------------------------------------------------------- category card --- */

const CategoryCard = ({
  category,
  title,
  countLabel,
  selected,
  onPress,
}: {
  category: MitzvaCategory;
  title: string;
  countLabel: string;
  selected: boolean;
  onPress: () => void;
}) => {
  const Icon = CATEGORY_ICONS[category.icon];
  const gold = GOLD_BADGES.has(category.icon);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ expanded: selected }}
      style={({ pressed }) => [styles.gridCell, pressed && styles.cellPressed]}
    >
      <Card
        variant={selected ? 'blueTint' : 'default'}
        radius={radii.card}
        style={StyleSheet.flatten([styles.catCard, selected && styles.catCardSelected])}
        contentStyle={StyleSheet.flatten([styles.catContent, selected && styles.catContentSelected])}
      >
        <View style={styles.badge}>
          <LinearGradient
            colors={
              gold
                ? [rgba(colors.gold400, 0.3), rgba(colors.gold600, 0.14)]
                : gradients.blueTint
            }
            start={{ x: 0.15, y: 0 }}
            end={{ x: 0.85, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 13 }]}
          />
          <Icon size={20} color={gold ? colors.gold800 : colors.blue700} strokeWidth={1.5} />
        </View>
        <Text style={styles.catTitle} numberOfLines={2}>
          {title}
        </Text>
        <Text style={styles.catCount}>{countLabel}</Text>
      </Card>
    </Pressable>
  );
};

/* ---------------------------------------------------------------- screen --- */

const MitzvotScreen = ({ navigation }: Props) => {
  const { t } = useTranslation();
  const { gate } = usePremiumGate();

  /** Grid rows of two — deterministic 2-column layout */
  const rows = useMemo(() => {
    const r: MitzvaCategory[][] = [];
    for (let i = 0; i < MITZVA_CATEGORIES.length; i += 2) {
      r.push(MITZVA_CATEGORIES.slice(i, i + 2));
    }
    return r;
  }, []);

  /* accordion state: the category rendered in the panel + open/close progress */
  const [panelCat, setPanelCat] = useState<MitzvaCategory | null>(null);
  const [panelH, setPanelH] = useState(0);
  const panelAnim = useRef(new Animated.Value(0)).current;

  const togglePanel = (cat: MitzvaCategory) => {
    Haptics.selectionAsync();
    if (panelCat?.id === cat.id) {
      Animated.timing(panelAnim, {
        toValue: 0,
        duration: 280,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: false, // height animation
      }).start(({ finished }) => {
        if (finished) setPanelCat(null);
      });
    } else {
      setPanelCat(cat);
      Animated.timing(panelAnim, {
        toValue: 1,
        duration: 340,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false, // height animation
      }).start();
    }
  };

  const openItem = (categoryId: string, item: MitzvaItem) => {
    Haptics.selectionAsync();
    gate(() => navigation.navigate('MitzvaDetail', { categoryId, itemId: item.id }))();
  };

  const categoryTitle = (cat: MitzvaCategory) => {
    const key = TITLE_KEYS[cat.id];
    return key ? t(key) : cat.titleHe;
  };

  const panelHeight = panelAnim.interpolate({ inputRange: [0, 1], outputRange: [0, panelH] });

  return (
    <Screen>
      <ScreenHeader title={t('mitzvot.title')} subtitle={t('mitzvot.subtitle')} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 2r group label above the grid */}
        <Text style={styles.groupLabel}>{t('mitzvot.categories')}</Text>

        {/* --- 2-column category grid, staggered rise --- */}
        {rows.map((pair, i) => (
          <RiseIn key={pair[0].id} delay={60 + i * 100}>
            <View style={styles.gridRow}>
              {pair.map((cat) => (
                <CategoryCard
                  key={cat.id}
                  category={cat}
                  title={categoryTitle(cat)}
                  countLabel={t('mitzvot.items', { count: cat.items.length })}
                  selected={panelCat?.id === cat.id}
                  onPress={() => togglePanel(cat)}
                />
              ))}
              {pair.length === 1 && <View style={styles.gridCell} />}
            </View>
          </RiseIn>
        ))}

        {/* --- animated accordion: the selected category's items as rows --- */}
        <Animated.View style={[styles.panelClip, { height: panelHeight, opacity: panelAnim }]}>
          <View
            style={styles.panelInner}
            onLayout={(e) => setPanelH(Math.ceil(e.nativeEvent.layout.height))}
          >
            {panelCat && (
              <Card radius={radii.card} contentStyle={styles.panelContent}>
                {panelCat.items.map((item, idx) => (
                  <Pressable
                    key={item.id}
                    onPress={() => openItem(panelCat.id, item)}
                    accessibilityRole="button"
                    accessibilityLabel={item.title}
                    style={({ pressed }) => [
                      styles.itemRow,
                      idx > 0 && styles.itemRowDivider,
                      pressed && styles.pressedFade,
                    ]}
                  >
                    {/* RTL: numeral renders right, title middle, forward chevron left */}
                    <Text style={styles.itemNumeral}>{hebrewIndex(idx + 1)}</Text>
                    <Text style={styles.itemTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <ChevronLeftIcon size={15} color={CHEVRON_GRAY} strokeWidth={2} />
                  </Pressable>
                ))}
              </Card>
            )}
          </View>
        </Animated.View>
      </ScrollView>
    </Screen>
  );
};

export default MitzvotScreen;

/* ---------------------------------------------------------------- styles --- */

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: spacing.screenX,
    paddingTop: 4,
    paddingBottom: 32,
  },
  pressedFade: {
    opacity: 0.7,
  },

  /* group label — 2r: 13px / 700 / #8A93A3 */
  groupLabel: {
    fontFamily: fonts.heeboBold,
    fontSize: 13,
    color: colors.muted2,
    textAlign: 'right',
    marginBottom: 10,
  },

  /* grid */
  gridRow: {
    flexDirection: 'row', // RTL: first category renders right
    gap: 12,
    marginBottom: 12,
  },
  gridCell: {
    flex: 1,
  },
  cellPressed: {
    transform: [{ scale: 0.98 }],
  },
  catCard: {
    flex: 1,
  },
  catCardSelected: {
    // spec selection state: 2px #0F2A4A frame + blue-tint background
    borderWidth: 2,
    borderColor: colors.blue700,
  },
  catContent: {
    padding: 16,
    gap: 10,
    alignItems: 'flex-start', // RTL: right-aligned column
  },
  catContentSelected: {
    padding: 15, // compensate the 1px→2px border so content doesn't shift
  },
  badge: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  catTitle: {
    fontFamily: fonts.frank,
    fontSize: 17,
    lineHeight: 23,
    color: colors.ink,
    textAlign: 'right',
  },
  catCount: {
    fontFamily: fonts.heebo,
    fontSize: 12,
    color: colors.muted2,
    textAlign: 'right',
    marginTop: -4,
  },

  /* accordion panel */
  panelClip: {
    overflow: 'hidden',
  },
  panelInner: {
    paddingTop: 4,
    paddingBottom: 6,
  },
  panelContent: {
    padding: 0,
  },
  itemRow: {
    flexDirection: 'row', // RTL: numeral right, title middle, chevron left
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  itemRowDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  itemNumeral: {
    fontFamily: fonts.frankMedium,
    fontSize: 13.5,
    color: colors.gold700,
    minWidth: 20,
    textAlign: 'center',
  },
  itemTitle: {
    flex: 1,
    fontFamily: fonts.heeboSemi,
    fontSize: 14,
    color: colors.ink,
    textAlign: 'right',
  },
});
