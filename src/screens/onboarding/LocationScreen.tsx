/**
 * LocationScreen (2l) — location picker: GPS auto-detect CTA, "או בחר עיר"
 * divider, city search field and the curated city list (selected row =
 * blue-tint background + blue check circle, per the 2l chunk).
 *
 * Flow: from Quiz → continue goes to SignUp; when re-opened from Settings
 * (onboardingCompleted) → continue simply saves and goes back.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, gradients, radii, shadows, spacing } from '../../constants/theme';
import { Screen } from '../../components/Screen';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Shimmer } from '../../components/Shimmer';
import {
  CheckIcon,
  ChevronRightIcon,
  GpsIcon,
  PinIcon,
  SearchIcon,
} from '../../components/icons';
import { CITIES, detectCity } from '../../services/location';
import { useUserStore } from '../../stores/userStore';

type Props = NativeStackScreenProps<RootStackParamList, 'Location'>;

/** rise-in (spec vrise: translateY(16px)+fade, 0.6s, staggered) */
const useRise = (delay: number) => {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 600,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [v, delay]);
  return {
    opacity: v,
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
  };
};

const LocationScreen = ({ navigation }: Props) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const storedLocation = useUserStore((s) => s.location);
  const onboardingCompleted = useUserStore((s) => s.onboardingCompleted);
  const setLocation = useUserStore((s) => s.setLocation);

  // default selection: previously saved city, else Jerusalem
  const [selectedKey, setSelectedKey] = useState<string>(storedLocation?.key ?? 'jerusalem');
  const [query, setQuery] = useState('');
  const [detecting, setDetecting] = useState(false);
  const [detectMessage, setDetectMessage] = useState<'denied' | 'error' | null>(null);
  const [gpsWidth, setGpsWidth] = useState(0);

  const titleRise = useRise(0);
  const gpsRise = useRise(50);
  const listRise = useRise(120);

  const filteredCities = useMemo(() => {
    const q = query.trim();
    if (!q) return CITIES;
    return CITIES.filter(
      (c) => t(`cities.${c.key}`).includes(q) || c.name.includes(q)
    );
  }, [query, t]);

  const onDetect = async () => {
    if (detecting) return;
    setDetecting(true);
    setDetectMessage(null);
    const result = await detectCity();
    setDetecting(false);
    if (result.status === 'granted' && result.city) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setQuery('');
      setSelectedKey(result.city.key);
      setLocation(result.city);
    } else {
      setDetectMessage(result.status === 'denied' ? 'denied' : 'error');
    }
  };

  const onSelectCity = (key: string) => {
    Haptics.selectionAsync();
    setSelectedKey(key);
  };

  const onContinue = () => {
    const city = CITIES.find((c) => c.key === selectedKey) ?? CITIES[0];
    setLocation(city);
    if (onboardingCompleted) navigation.goBack();
    else navigation.navigate('SignUp');
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* header: back chevron (RTL — points right) */}
        <View style={[styles.header, { paddingTop: Math.max(insets.top, 44) + 10 }]}>
          <Pressable
            onPress={() => navigation.goBack()}
            hitSlop={10}
            style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
          >
            <ChevronRightIcon size={20} color={colors.ink} strokeWidth={2} />
          </Pressable>
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View style={[styles.titleBlock, titleRise]}>
            <Text style={styles.title}>{t('location.title')}</Text>
            <Text style={styles.subtitle}>{t('location.subtitle')}</Text>
          </Animated.View>

          {/* GPS auto-detect CTA (58px, blue gradient, gold GPS icon, shimmer) */}
          <Animated.View style={gpsRise}>
            <Pressable
              onPress={onDetect}
              onLayout={(e) => setGpsWidth(e.nativeEvent.layout.width)}
              style={({ pressed }) => [
                styles.gpsButton,
                shadows.buttonBlue,
                pressed && { opacity: 0.92, transform: [{ scale: 0.985 }] },
              ]}
            >
              <LinearGradient
                colors={gradients.primaryButton}
                locations={[0, 0.75]}
                start={{ x: 0, y: 0 }}
                end={{ x: 0.35, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.insetHighlight} />
              {gpsWidth > 0 && <Shimmer width={gpsWidth} duration={3200} opacity={0.2} />}
              {detecting ? (
                <ActivityIndicator color={colors.gold500} />
              ) : (
                <>
                  <GpsIcon size={19} color={colors.gold500} strokeWidth={1.7} />
                  <Text style={styles.gpsLabel}>{t('location.autoDetect')}</Text>
                </>
              )}
            </Pressable>
            {detectMessage && (
              <Text style={styles.detectMessage}>
                {t(detectMessage === 'denied' ? 'location.denied' : 'location.error')}
              </Text>
            )}
          </Animated.View>

          <Animated.View style={listRise}>
            {/* divider: "או בחר עיר" */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerLabel}>{t('location.orChooseCity')}</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* search field */}
            <View style={[styles.searchField, shadows.card]}>
              <LinearGradient
                colors={gradients.card}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={[StyleSheet.absoluteFill, { borderRadius: radii.input - 1 }]}
              />
              <SearchIcon size={17} color={colors.muted3} strokeWidth={1.8} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={t('location.searchPlaceholder')}
                placeholderTextColor={colors.muted3}
                style={styles.searchInput}
                autoCorrect={false}
                returnKeyType="search"
              />
            </View>

            {/* city list */}
            {filteredCities.length > 0 && (
              <View style={[styles.listCard, shadows.card]}>
                <LinearGradient
                  colors={gradients.card}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 1 }}
                  style={[StyleSheet.absoluteFill, { borderRadius: radii.card - 1 }]}
                />
                {filteredCities.map((city, index) => {
                  const selected = city.key === selectedKey;
                  return (
                    <Pressable
                      key={city.key}
                      onPress={() => onSelectCity(city.key)}
                      style={({ pressed }) => [
                        styles.cityRow,
                        index > 0 && styles.cityRowBorder,
                        pressed && !selected && { backgroundColor: colors.divider },
                      ]}
                    >
                      {selected && (
                        <LinearGradient
                          colors={gradients.blueTint}
                          start={{ x: 0.5, y: 0 }}
                          end={{ x: 0.5, y: 1 }}
                          style={StyleSheet.absoluteFill}
                        />
                      )}
                      <View style={styles.cityName}>
                        {selected && <PinIcon size={17} color={colors.blue700} strokeWidth={1.7} />}
                        <Text style={selected ? styles.cityLabelSelected : styles.cityLabel}>
                          {t(`cities.${city.key}`)}
                        </Text>
                      </View>
                      {selected && (
                        <View style={styles.checkCircle}>
                          <LinearGradient
                            colors={gradients.primaryButton}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 0.35, y: 1 }}
                            style={[StyleSheet.absoluteFill, { borderRadius: 11 }]}
                          />
                          <CheckIcon size={12} color={colors.white} strokeWidth={2.6} />
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            )}
          </Animated.View>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 34) + 12 }]}>
          <PrimaryButton title={t('common.continue')} onPress={onContinue} height={54} />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
};

export default LocationScreen;

/* ---------------------------------------------------------------- styles --- */

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.screenX,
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
  scrollContent: {
    paddingHorizontal: spacing.screenX,
    paddingBottom: 16,
  },
  titleBlock: {
    paddingTop: 14,
    gap: 8,
  },
  title: {
    fontFamily: fonts.david,
    fontSize: 29,
    lineHeight: 38,
    color: colors.ink,
    textAlign: 'right',
  },
  subtitle: {
    fontFamily: fonts.heeboLight,
    fontSize: 14.5,
    lineHeight: 22,
    color: colors.muted,
    textAlign: 'right',
  },
  gpsButton: {
    marginTop: 22,
    height: 58,
    borderRadius: radii.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    overflow: 'hidden',
  },
  insetHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  gpsLabel: {
    fontFamily: fonts.heeboSemi,
    fontSize: 15.5,
    color: colors.white,
  },
  detectMessage: {
    marginTop: 10,
    fontFamily: fonts.heebo,
    fontSize: 12.5,
    color: colors.muted2,
    textAlign: 'center',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 22,
    marginBottom: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border2,
  },
  dividerLabel: {
    fontFamily: fonts.heebo,
    fontSize: 12.5,
    color: colors.muted3,
  },
  searchField: {
    height: 50,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border2,
    backgroundColor: colors.card,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    overflow: 'hidden',
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontFamily: fonts.heebo,
    fontSize: 14.5,
    color: colors.ink,
    textAlign: 'right',
    paddingVertical: 0,
  },
  listCard: {
    marginTop: 16,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    paddingHorizontal: 18,
  },
  cityRowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  cityName: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  cityLabel: {
    fontFamily: fonts.heebo,
    fontSize: 15,
    color: colors.body,
    textAlign: 'right',
  },
  cityLabelSelected: {
    fontFamily: fonts.heeboBold,
    fontSize: 15,
    color: colors.blue700,
    textAlign: 'right',
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  footer: {
    paddingTop: 10,
    paddingHorizontal: spacing.screenX,
  },
});
