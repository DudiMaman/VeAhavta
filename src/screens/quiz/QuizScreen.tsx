/**
 * QuizScreen (2f–2i) — 4-step personalization questionnaire.
 * One screen, four internal steps with rise-in transitions:
 *   1. gender · 2. age group · 3. goals (multi-select) · 4. connection level.
 * Header: back chevron (RTL — points right), 4-segment gold progress bar, "1/4".
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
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
import Svg, { Circle, Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, gradients, shadows, spacing } from '../../constants/theme';
import { Screen } from '../../components/Screen';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SelectableCard } from '../../components/SelectableCard';
import {
  BellIcon,
  BookIcon,
  CandleIcon,
  ChevronRightIcon,
  HeartIcon,
  StarIcon,
  SunIcon,
} from '../../components/icons';
import {
  useUserStore,
  type AgeGroup,
  type ConnectionLevel,
  type Goal,
} from '../../stores/userStore';

type Props = NativeStackScreenProps<RootStackParamList, 'Quiz'>;

const TOTAL_STEPS = 4;

/* ---------------------------------------------------------------- data --- */

const AGE_OPTIONS: { id: NonNullable<AgeGroup>; labelKey: string }[] = [
  { id: '18-24', labelKey: 'quiz.age1' },
  { id: '25-34', labelKey: 'quiz.age2' },
  { id: '35-44', labelKey: 'quiz.age3' },
  { id: '45-54', labelKey: 'quiz.age4' },
  { id: '55+', labelKey: 'quiz.age5' },
];

const GOAL_OPTIONS: {
  id: Goal;
  labelKey: string;
  Icon: (props: { size?: number; color?: string; strokeWidth?: number }) => React.JSX.Element;
}[] = [
  { id: 'tefila', labelKey: 'quiz.goalTefila', Icon: BellIcon },
  { id: 'zmanim', labelKey: 'quiz.goalZmanim', Icon: SunIcon },
  { id: 'shabbat', labelKey: 'quiz.goalShabbat', Icon: CandleIcon },
  { id: 'learning', labelKey: 'quiz.goalLearning', Icon: BookIcon },
  { id: 'tehilim', labelKey: 'quiz.goalTehilim', Icon: StarIcon },
  { id: 'habits', labelKey: 'quiz.goalHabits', Icon: HeartIcon },
];

const CONNECTION_OPTIONS: {
  id: NonNullable<ConnectionLevel>;
  labelKey: string;
  subKey: string;
}[] = [
  { id: 'observant', labelKey: 'quiz.connObservant', subKey: 'quiz.connObservantSub' },
  { id: 'traditional', labelKey: 'quiz.connTraditional', subKey: 'quiz.connTraditionalSub' },
  { id: 'connecting', labelKey: 'quiz.connConnecting', subKey: 'quiz.connConnectingSub' },
  { id: 'curious', labelKey: 'quiz.connCurious', subKey: 'quiz.connCuriousSub' },
];

const STEP_TITLES: { titleKey: string; subtitleKey: string }[] = [
  { titleKey: 'quiz.genderTitle', subtitleKey: 'quiz.genderSubtitle' },
  { titleKey: 'quiz.ageTitle', subtitleKey: 'quiz.ageSubtitle' },
  { titleKey: 'quiz.goalsTitle', subtitleKey: 'quiz.goalsSubtitle' },
  { titleKey: 'quiz.connectionTitle', subtitleKey: 'quiz.connectionSubtitle' },
];

/* ---------------------------------------------------- local gender icon --- */

/**
 * Minimal thin-stroke person mark per 2f — head + shoulders; the male variant
 * carries the gold kippah arc from the design.
 */
const PersonMark = ({ female, selected }: { female?: boolean; selected: boolean }) => {
  const stroke = selected ? colors.blue700 : colors.muted;
  return (
    <Svg width={32} height={32} viewBox="0 0 24 24">
      <Circle cx="12" cy="8" r="3.6" fill="none" stroke={stroke} strokeWidth={1.7} />
      <Path
        d="M5.5 20a6.5 6.5 0 0 1 13 0"
        fill="none"
        stroke={stroke}
        strokeWidth={1.7}
        strokeLinecap="round"
      />
      {!female && (
        <Path
          d="M8.5 8a7 7 0 0 1 7-2.4"
          fill="none"
          stroke={colors.gold600}
          strokeWidth={1.7}
          strokeLinecap="round"
        />
      )}
    </Svg>
  );
};

/** 66px soft circle behind the gender mark (2f) */
const GenderBadge = ({ female, selected }: { female?: boolean; selected: boolean }) => (
  <View style={[styles.genderBadge, selected && shadows.card]}>
    <LinearGradient
      colors={selected ? [colors.white, colors.divider] : [colors.bgTop, colors.bgBottom]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={[StyleSheet.absoluteFill, { borderRadius: 33 }]}
    />
    <PersonMark female={female} selected={selected} />
  </View>
);

/* ---------------------------------------------------------------- screen --- */

const QuizScreen = ({ navigation }: Props) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);

  const gender = useUserStore((s) => s.gender);
  const ageGroup = useUserStore((s) => s.ageGroup);
  const goals = useUserStore((s) => s.goals);
  const connectionLevel = useUserStore((s) => s.connectionLevel);
  const setGender = useUserStore((s) => s.setGender);
  const setAgeGroup = useUserStore((s) => s.setAgeGroup);
  const toggleGoal = useUserStore((s) => s.toggleGoal);
  const setConnectionLevel = useUserStore((s) => s.setConnectionLevel);

  // rise-in per step: title first, options block staggered 0.1s (spec: vrise .6s)
  const titleRise = useRef(new Animated.Value(0)).current;
  const bodyRise = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    titleRise.setValue(0);
    bodyRise.setValue(0);
    Animated.parallel([
      Animated.timing(titleRise, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(bodyRise, {
        toValue: 1,
        duration: 600,
        delay: 100,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [step, titleRise, bodyRise]);

  const rise = (v: Animated.Value) => ({
    opacity: v,
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
  });

  const select = useCallback((apply: () => void) => {
    Haptics.selectionAsync();
    apply();
  }, []);

  const answered =
    step === 0
      ? gender !== null
      : step === 1
        ? ageGroup !== null
        : step === 2
          ? goals.length > 0
          : connectionLevel !== null;

  const onBack = () => {
    if (step > 0) setStep((s) => s - 1);
    else navigation.goBack();
  };

  const onContinue = () => {
    if (step < TOTAL_STEPS - 1) {
      setStep((s) => s + 1);
    } else if (useUserStore.getState().onboardingCompleted) {
      // Retake from Profile ("עריכת פרטים") — return there, not into onboarding.
      navigation.goBack();
    } else {
      navigation.navigate('Location');
    }
  };

  const { titleKey, subtitleKey } = STEP_TITLES[step];

  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <View style={styles.genderRow}>
            <SelectableCard
              label={t('quiz.male')}
              selected={gender === 'male'}
              onPress={() => select(() => setGender('male'))}
              center
              icon={<GenderBadge selected={gender === 'male'} />}
              style={styles.genderCard}
            />
            <SelectableCard
              label={t('quiz.female')}
              selected={gender === 'female'}
              onPress={() => select(() => setGender('female'))}
              center
              icon={<GenderBadge female selected={gender === 'female'} />}
              style={styles.genderCard}
            />
          </View>
        );
      case 1:
        return (
          <View style={styles.optionList}>
            {AGE_OPTIONS.map((o) => (
              <SelectableCard
                key={o.id}
                label={t(o.labelKey)}
                selected={ageGroup === o.id}
                onPress={() => select(() => setAgeGroup(o.id))}
              />
            ))}
          </View>
        );
      case 2:
        return (
          <View style={styles.optionList}>
            {GOAL_OPTIONS.map(({ id, labelKey, Icon }) => {
              const isOn = goals.includes(id);
              return (
                <SelectableCard
                  key={id}
                  label={t(labelKey)}
                  selected={isOn}
                  onPress={() => select(() => toggleGoal(id))}
                  multiSelect
                  icon={
                    <Icon size={21} color={isOn ? colors.blue700 : colors.muted} strokeWidth={1.6} />
                  }
                />
              );
            })}
          </View>
        );
      default:
        return (
          <View style={styles.optionList}>
            {CONNECTION_OPTIONS.map((o) => (
              <SelectableCard
                key={o.id}
                label={t(o.labelKey)}
                sublabel={t(o.subKey)}
                selected={connectionLevel === o.id}
                onPress={() => select(() => setConnectionLevel(o.id))}
              />
            ))}
          </View>
        );
    }
  };

  return (
    <Screen>
      {/* header: back box · 4-segment progress · counter */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 44) + 10 }]}>
        <Pressable
          onPress={onBack}
          hitSlop={10}
          style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
        >
          <ChevronRightIcon size={20} color={colors.ink} strokeWidth={2} />
        </Pressable>
        <View style={styles.segments}>
          {Array.from({ length: TOTAL_STEPS }, (_, i) => (
            <View key={i} style={styles.segment}>
              {i <= step && (
                <LinearGradient
                  colors={gradients.goldBar}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={StyleSheet.absoluteFill}
                />
              )}
            </View>
          ))}
        </View>
        <Text style={styles.counter}>
          {t('quiz.stepOf', { current: step + 1, total: TOTAL_STEPS })}
        </Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <Animated.View style={[styles.titleBlock, rise(titleRise)]}>
          <Text style={styles.title}>{t(titleKey)}</Text>
          <Text style={styles.subtitle}>{t(subtitleKey)}</Text>
        </Animated.View>
        <Animated.View style={rise(bodyRise)}>{renderStep()}</Animated.View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 34) + 24 }]}>
        <PrimaryButton
          title={step === TOTAL_STEPS - 1 ? t('quiz.finishCta') : t('common.continue')}
          onPress={onContinue}
          disabled={!answered}
          height={54}
        />
      </View>
    </Screen>
  );
};

export default QuizScreen;

/* ---------------------------------------------------------------- styles --- */

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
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
  segments: {
    flex: 1,
    flexDirection: 'row',
    gap: 5,
  },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: 99,
    backgroundColor: colors.toggleOff,
    overflow: 'hidden',
  },
  counter: {
    fontFamily: fonts.heeboSemi,
    fontSize: 12.5,
    color: colors.muted3,
  },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 24 },
  titleBlock: {
    paddingTop: 38,
    paddingHorizontal: 28,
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
    lineHeight: 21,
    color: colors.muted,
    textAlign: 'right',
  },
  genderRow: {
    flexDirection: 'row',
    gap: 14,
    paddingTop: 30,
    paddingHorizontal: 28,
  },
  genderCard: {
    flex: 1,
    aspectRatio: 1 / 1.06,
    borderRadius: 20,
    justifyContent: 'center',
  },
  genderBadge: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  optionList: {
    gap: 11,
    paddingTop: 28,
    paddingHorizontal: 28,
  },
  footer: {
    paddingTop: 10,
    paddingHorizontal: 28,
  },
});
