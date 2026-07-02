/**
 * SignInScreen — returning-user sign-in. Same design language as SignUp
 * (no dedicated chunk: 2f–2i header pattern + 2l card/field patterns).
 *
 * Auth is a local mock (userStore.signIn); on success returns to where it was
 * opened from, or resets to Main when opened as the stack root.
 */
import React, { useEffect, useRef, useState } from 'react';
import {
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
  type KeyboardTypeOptions,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, radii, spacing } from '../../constants/theme';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import { BrandRow } from '../../components/BrandRow';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ChevronRightIcon, EyeIcon, LockIcon, MailIcon } from '../../components/icons';
import { useUserStore } from '../../stores/userStore';

type Props = NativeStackScreenProps<RootStackParamList, 'SignIn'>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

/* ------------------------------------------------------------ input field --- */

interface FieldProps {
  icon: React.ReactNode;
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  error?: string;
  secureToggle?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoComplete?: 'email' | 'password';
}

const Field = ({
  icon,
  value,
  onChangeText,
  placeholder,
  error,
  secureToggle = false,
  keyboardType = 'default',
  autoComplete,
}: FieldProps) => {
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.fieldWrap}>
      <View
        style={[
          styles.field,
          focused && { borderColor: colors.blue700 },
          !!error && !focused && { borderColor: colors.gold700 },
        ]}
      >
        {icon}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.muted3}
          style={styles.fieldInput}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          secureTextEntry={secureToggle && !visible}
          keyboardType={keyboardType}
          autoCapitalize="none"
          autoComplete={autoComplete}
          autoCorrect={false}
        />
        {secureToggle && (
          <Pressable
            onPress={() => setVisible((s) => !s)}
            hitSlop={10}
            style={({ pressed }) => pressed && { opacity: 0.6 }}
          >
            <EyeIcon size={19} color={colors.muted2} strokeWidth={1.5} off={!visible} />
          </Pressable>
        )}
      </View>
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
};

/* ---------------------------------------------------------------- screen --- */

const SignInScreen = ({ navigation }: Props) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const signIn = useUserStore((s) => s.signIn);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const brandRise = useRise(0);
  const titleRise = useRise(60);
  const cardRise = useRise(120);
  const ctaRise = useRise(180);

  const emailError = !EMAIL_RE.test(email.trim()) ? t('auth.invalidEmail') : undefined;
  const passwordError = password.length < 6 ? t('auth.passwordShort') : undefined;
  const hasErrors = !!(emailError || passwordError);

  const onSubmit = () => {
    if (hasErrors) {
      setSubmitted(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    signIn(email.trim());
    const { onboardingCompleted, completeOnboarding } = useUserStore.getState();
    if (onboardingCompleted && navigation.canGoBack()) {
      // Re-authentication from Settings — return to where the user was.
      navigation.goBack();
    } else {
      // A returning user signing in mid-onboarding skips the rest of the
      // funnel: mark onboarding done and land on the app itself.
      completeOnboarding();
      navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* header: back chevron (RTL — points right) */}
        <View style={[styles.header, { paddingTop: Math.max(insets.top, 44) + 10 }]}>
          {navigation.canGoBack() && (
            <Pressable
              onPress={() => navigation.goBack()}
              hitSlop={10}
              style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
            >
              <ChevronRightIcon size={20} color={colors.ink} strokeWidth={2} />
            </Pressable>
          )}
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View style={[styles.brand, brandRise]}>
            <BrandRow size={18} />
          </Animated.View>

          <Animated.View style={[styles.titleBlock, titleRise]}>
            <Text style={styles.title}>{t('auth.signInTitle')}</Text>
            <Text style={styles.subtitle}>{t('auth.signInSubtitle')}</Text>
          </Animated.View>

          <Animated.View style={cardRise}>
            <Card style={styles.card} contentStyle={styles.cardContent} radius={radii.cardLg}>
              <Field
                icon={<MailIcon size={18} color={colors.muted2} strokeWidth={1.6} />}
                value={email}
                onChangeText={setEmail}
                placeholder={t('auth.emailPlaceholder')}
                error={submitted ? emailError : undefined}
                keyboardType="email-address"
                autoComplete="email"
              />
              <Field
                icon={<LockIcon size={18} color={colors.muted2} strokeWidth={1.6} />}
                value={password}
                onChangeText={setPassword}
                placeholder={t('auth.passwordPlaceholder')}
                error={submitted ? passwordError : undefined}
                secureToggle
                autoComplete="password"
              />
            </Card>
          </Animated.View>

          <Animated.View style={ctaRise}>
            <PrimaryButton
              title={t('auth.signInCta')}
              onPress={onSubmit}
              height={54}
              style={styles.cta}
            />
            <View style={styles.linkRow}>
              <Text style={styles.linkMuted}>{t('auth.noAccount')}</Text>
              <Pressable
                onPress={() => navigation.navigate('SignUp')}
                hitSlop={8}
                style={({ pressed }) => pressed && { opacity: 0.6 }}
              >
                <Text style={styles.linkAction}>{t('auth.toSignUp')}</Text>
              </Pressable>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
};

export default SignInScreen;

/* ---------------------------------------------------------------- styles --- */

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.screenX,
    minHeight: 50,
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
    flexGrow: 1,
    paddingHorizontal: spacing.screenX,
    paddingBottom: 46,
  },
  brand: {
    alignItems: 'center',
    marginTop: 16,
  },
  titleBlock: {
    marginTop: 22,
    gap: 8,
    alignItems: 'center',
  },
  title: {
    fontFamily: fonts.david,
    fontSize: 29,
    lineHeight: 38,
    color: colors.ink,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: fonts.heeboLight,
    fontSize: 14.5,
    lineHeight: 22,
    color: colors.muted,
    textAlign: 'center',
  },
  card: {
    marginTop: 26,
  },
  cardContent: {
    padding: 18,
    gap: 12,
  },
  fieldWrap: {
    gap: 6,
  },
  field: {
    height: 50,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border2,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  fieldInput: {
    flex: 1,
    height: '100%',
    fontFamily: fonts.heebo,
    fontSize: 14.5,
    color: colors.ink,
    textAlign: 'right',
    paddingVertical: 0,
  },
  fieldError: {
    fontFamily: fonts.heebo,
    fontSize: 12,
    color: colors.gold800,
    textAlign: 'right',
    paddingHorizontal: 4,
  },
  cta: {
    marginTop: 22,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 18,
  },
  linkMuted: {
    fontFamily: fonts.heebo,
    fontSize: 13.5,
    color: colors.muted,
  },
  linkAction: {
    fontFamily: fonts.heeboSemi,
    fontSize: 13.5,
    color: colors.blue700,
  },
});
