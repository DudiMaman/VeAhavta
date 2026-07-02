/**
 * LanguageScreen — בחירת שפה. Pushed screen (back header), mirrors the 2l
 * city list: one card of rows divided by the warm divider; the selected
 * language row gets the blue-tint background, a globe icon, a bold blue name
 * and a blue check circle. Tapping a row applies the language via
 * applyLanguage() (async — an RTL⇄LTR change reloads the app from inside it).
 * Not premium-gated.
 */
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, gradients, radii, spacing } from '../../constants/theme';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Card } from '../../components/Card';
import { CheckIcon, GlobeIcon } from '../../components/icons';
import { SUPPORTED_LANGUAGES, languageDisplayName } from '../../i18n';
import { applyLanguage } from '../../i18n/applyLanguage';
import { useSettingsStore } from '../../stores/settingsStore';

type Props = NativeStackScreenProps<RootStackParamList, 'LanguageSettings'>;

const LanguageScreen = (_props: Props) => {
  const { t } = useTranslation();
  const language = useSettingsStore((s) => s.language);

  /** language code currently being applied (guards double taps) */
  const [pending, setPending] = useState<string | null>(null);

  // vrise entrance for the list card (.6s ease-out)
  const rise = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    Animated.timing(rise, {
      toValue: 1,
      duration: 600,
      delay: 50,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [rise]);

  const onSelect = (code: string) => {
    if (pending || code === language) return;
    Haptics.selectionAsync().catch(() => {});
    setPending(code);
    // async — if text direction flips (RTL⇄LTR) the app reloads inside applyLanguage
    applyLanguage(code)
      .catch(() => {})
      .finally(() => setPending(null));
  };

  return (
    <Screen>
      <ScreenHeader title={t('language.title')} subtitle={t('language.subtitle')} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={{
            opacity: rise,
            transform: [
              { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
            ],
          }}
        >
          <Card contentStyle={styles.listContent}>
            {SUPPORTED_LANGUAGES.map((code, index) => {
              const selected = code === language;
              return (
                <View key={code}>
                  {index > 0 && <View style={styles.divider} />}
                  <Pressable
                    onPress={() => onSelect(code)}
                    disabled={pending !== null}
                    style={({ pressed }) => [styles.row, pressed && !selected && styles.rowPressed]}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    {selected && (
                      <LinearGradient
                        colors={gradients.blueTint}
                        start={{ x: 0.5, y: 0 }}
                        end={{ x: 0.5, y: 1 }}
                        style={StyleSheet.absoluteFill}
                      />
                    )}
                    <View style={styles.rowMain}>
                      {selected && <GlobeIcon size={17} color={colors.blue700} strokeWidth={1.7} />}
                      <Text style={selected ? styles.nameSelected : styles.name}>
                        {languageDisplayName(code)}
                      </Text>
                    </View>
                    {pending === code ? (
                      <ActivityIndicator size="small" color={colors.blue700} />
                    ) : selected ? (
                      <View style={styles.checkCircle}>
                        <LinearGradient
                          colors={gradients.toggleBlue}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={StyleSheet.absoluteFill}
                        />
                        <CheckIcon size={12} color={colors.white} strokeWidth={2.6} />
                      </View>
                    ) : null}
                  </Pressable>
                </View>
              );
            })}
          </Card>
        </Animated.View>
      </ScrollView>
    </Screen>
  );
};

/* ---------------------------------------------------------------- styles --- */

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: {
    paddingTop: 4,
    paddingHorizontal: spacing.screenX,
    paddingBottom: 30,
  },
  listContent: { padding: 0 },

  /* 2l list row: padding 15/18, divider #F5F1E8 */
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 11,
    paddingVertical: 15,
    paddingHorizontal: 18,
  },
  rowPressed: {
    backgroundColor: colors.divider,
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  name: {
    flex: 1,
    fontFamily: fonts.heebo,
    fontSize: 15.5,
    color: colors.body,
    textAlign: 'right',
  },
  nameSelected: {
    flex: 1,
    fontFamily: fonts.heeboBold,
    fontSize: 15.5,
    color: colors.blue700,
    textAlign: 'right',
  },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
  },

  /* blue check circle — 2l: 22px, blue gradient, white check */
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: radii.chip,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: colors.blue700,
    // 2l: 0 4px 10px rgba(15,42,74,.3)
    shadowColor: colors.blue700,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 4,
  },
});

export default LanguageScreen;
