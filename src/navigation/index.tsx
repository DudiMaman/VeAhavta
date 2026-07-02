/**
 * Root navigation — Splash → Onboarding(4) → Quiz(4) → Location → SignUp →
 * Paywall → Main tabs. Paywall is a modal reachable from anywhere (premium gate).
 */
import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import type { MainTabsParamList, RootStackParamList } from './types';
import { TabBar } from './TabBar';
import { colors } from '../constants/theme';

import SplashScreen from '../screens/SplashScreen';
import OnboardingScreen from '../screens/onboarding/OnboardingScreen';
import QuizScreen from '../screens/quiz/QuizScreen';
import LocationScreen from '../screens/onboarding/LocationScreen';
import SignUpScreen from '../screens/auth/SignUpScreen';
import SignInScreen from '../screens/auth/SignInScreen';
import PaywallScreen from '../screens/paywall/PaywallScreen';
import PaywallCompareScreen from '../screens/paywall/PaywallCompareScreen';
import HomeScreen from '../screens/main/HomeScreen';
import ZmanimScreen from '../screens/main/ZmanimScreen';
import ShabbatScreen from '../screens/main/ShabbatScreen';
import DailyContentScreen from '../screens/main/DailyContentScreen';
import SettingsScreen from '../screens/main/SettingsScreen';
import RemindersScreen from '../screens/main/RemindersScreen';
import PrayersScreen from '../screens/content/PrayersScreen';
import PrayerReaderScreen from '../screens/content/PrayerReaderScreen';
import TehillimScreen from '../screens/content/TehillimScreen';
import TehillimReaderScreen from '../screens/content/TehillimReaderScreen';
import MitzvotScreen from '../screens/content/MitzvotScreen';
import MitzvaDetailScreen from '../screens/content/MitzvaDetailScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import LanguageScreen from '../screens/profile/LanguageScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tabs = createBottomTabNavigator<MainTabsParamList>();

const MainTabs = () => (
  <Tabs.Navigator
    screenOptions={{ headerShown: false, freezeOnBlur: true }}
    tabBar={(props) => <TabBar {...props} />}
  >
    <Tabs.Screen name="Home" component={HomeScreen} />
    <Tabs.Screen name="Zmanim" component={ZmanimScreen} />
    <Tabs.Screen name="Shabbat" component={ShabbatScreen} />
    <Tabs.Screen name="DailyContent" component={DailyContentScreen} />
    <Tabs.Screen name="Settings" component={SettingsScreen} />
  </Tabs.Navigator>
);

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.bgTop,
    primary: colors.blue700,
    card: colors.card,
    text: colors.ink,
    border: colors.border,
  },
};

export const AppNavigator = () => (
  <NavigationContainer theme={navTheme}>
    <Stack.Navigator
      initialRouteName="Splash"
      // 'default' uses the native platform push transition, which is
      // direction-aware (slides from the correct side in both RTL and LTR).
      screenOptions={{ headerShown: false, animation: 'default', freezeOnBlur: true }}
    >
      <Stack.Screen name="Splash" component={SplashScreen} options={{ animation: 'fade' }} />
      <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ animation: 'fade' }} />
      <Stack.Screen name="Quiz" component={QuizScreen} />
      <Stack.Screen name="Location" component={LocationScreen} />
      <Stack.Screen name="SignUp" component={SignUpScreen} />
      <Stack.Screen name="SignIn" component={SignInScreen} />
      <Stack.Screen
        name="Paywall"
        component={PaywallScreen}
        options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }}
      />
      <Stack.Screen
        name="PaywallCompare"
        component={PaywallCompareScreen}
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
      <Stack.Screen name="Main" component={MainTabs} options={{ animation: 'fade' }} />
      <Stack.Screen name="Reminders" component={RemindersScreen} />
      <Stack.Screen name="Prayers" component={PrayersScreen} />
      <Stack.Screen name="PrayerReader" component={PrayerReaderScreen} />
      <Stack.Screen name="Tehillim" component={TehillimScreen} />
      <Stack.Screen name="TehillimReader" component={TehillimReaderScreen} />
      <Stack.Screen name="Mitzvot" component={MitzvotScreen} />
      <Stack.Screen name="MitzvaDetail" component={MitzvaDetailScreen} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="LanguageSettings" component={LanguageScreen} />
    </Stack.Navigator>
  </NavigationContainer>
);
