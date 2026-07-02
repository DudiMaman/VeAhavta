/**
 * LanguageSuggestSheet — first-launch bottom drawer.
 * Rule: if the device language differs from the app default (Hebrew) and we
 * support it, offer to switch: "לעבור ל־X" / "להישאר בעברית", side by side.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts, gradients, radii, shadows } from '../constants/theme';
import { GlobeIcon } from './icons';
import { useUserStore } from '../stores/userStore';
import { useSettingsStore } from '../stores/settingsStore';
import { DEFAULT_LANGUAGE, getSupportedDeviceLanguage, languageDisplayName } from '../i18n';
import { applyLanguage } from '../i18n/applyLanguage';

export const LanguageSuggestSheet = () => {
  const { t } = useTranslation();
  const hasSeen = useUserStore((s) => s.hasSeenLanguageSuggestion);
  const markSeen = useUserStore((s) => s.markLanguageSuggestionSeen);
  const currentLanguage = useSettingsStore((s) => s.language);

  const [visible, setVisible] = useState(false);
  const [deviceLang, setDeviceLang] = useState<string | null>(null);
  const slide = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (hasSeen || currentLanguage !== DEFAULT_LANGUAGE) return;
    const detected = getSupportedDeviceLanguage();
    if (detected && detected !== DEFAULT_LANGUAGE) {
      setDeviceLang(detected);
      const timer = setTimeout(() => setVisible(true), 1200);
      return () => clearTimeout(timer);
    }
    // Device language equals the default — nothing happens (per spec).
  }, [hasSeen, currentLanguage]);

  useEffect(() => {
    if (visible) {
      Animated.timing(slide, {
        toValue: 1,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }
  }, [visible, slide]);

  if (!visible || !deviceLang) return null;

  const langName = languageDisplayName(deviceLang);
  const close = () => {
    markSeen();
    setVisible(false);
  };
  const switchLanguage = async () => {
    markSeen();
    setVisible(false);
    await applyLanguage(deviceLang);
  };

  const translateY = slide.interpolate({ inputRange: [0, 1], outputRange: [320, 0] });

  return (
    <Modal transparent visible animationType="fade" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} />
      <Animated.View style={[styles.sheet, shadows.cardStrong, { transform: [{ translateY }] }]}>
        <LinearGradient colors={gradients.card} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={StyleSheet.absoluteFill} />
        <View style={styles.handle} />
        <View style={styles.iconBadge}>
          <LinearGradient colors={gradients.blueTint} style={StyleSheet.absoluteFill} />
          <GlobeIcon size={26} color={colors.blue700} />
        </View>
        <Text style={styles.title}>{t('language.suggestTitle')}</Text>
        <Text style={styles.body}>{t('language.suggestBody', { language: langName })}</Text>
        <View style={styles.buttons}>
          <Pressable onPress={switchLanguage} style={({ pressed }) => [styles.primaryBtn, shadows.buttonBlue, pressed && { opacity: 0.9 }]}>
            <LinearGradient
              colors={gradients.ctaBlue}
              locations={gradients.ctaBlueLocations}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0.9 }}
              style={StyleSheet.absoluteFill}
            />
            <Text style={styles.primaryText}>{t('language.switchTo', { language: langName })}</Text>
          </Pressable>
          <Pressable onPress={close} style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.8 }]}>
            <Text style={styles.secondaryText}>{t('language.stayIn')}</Text>
          </Pressable>
        </View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(8,23,41,0.45)',
  },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: radii.headerBottom,
    borderTopRightRadius: radii.headerBottom,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 42,
    alignItems: 'center',
    overflow: 'hidden',
    backgroundColor: colors.card,
  },
  handle: {
    width: 42,
    height: 4.5,
    borderRadius: 99,
    backgroundColor: colors.border2,
    marginBottom: 18,
  },
  iconBadge: {
    width: 54,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 14,
  },
  title: {
    fontFamily: fonts.frank,
    fontSize: 20,
    color: colors.ink,
    textAlign: 'center',
    marginBottom: 8,
  },
  body: {
    fontFamily: fonts.heebo,
    fontSize: 14,
    lineHeight: 22,
    color: colors.muted,
    textAlign: 'center',
    marginBottom: 20,
    maxWidth: 320,
  },
  buttons: {
    flexDirection: 'row',
    gap: 10,
    alignSelf: 'stretch',
  },
  primaryBtn: {
    flex: 1.2,
    height: 52,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  primaryText: {
    fontFamily: fonts.heeboSemi,
    fontSize: 14.5,
    color: colors.white,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  secondaryBtn: {
    flex: 1,
    height: 52,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.border2,
    backgroundColor: colors.white,
  },
  secondaryText: {
    fontFamily: fonts.heeboSemi,
    fontSize: 14.5,
    color: colors.blue700,
  },
});
