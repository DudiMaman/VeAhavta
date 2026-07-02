/**
 * Design tokens — source of truth: design/README.md + design/Veahavta Screens v2.dc.html
 * High-fidelity values; do not invent new colors/shadows, always import from here.
 */

/** Tint helper — '#RRGGBB' theme token + alpha → 'rgba(r,g,b,a)' */
export function rgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

export const colors = {
  // Deep blues
  blue900: '#081729',
  blue800: '#0C2340',
  blue700: '#0F2A4A', // Primary
  blue600: '#123156',
  blue600b: '#16365C',
  blue500: '#1B4270',
  blue500b: '#22497A',
  blue400: '#2E5285',

  // Golds
  gold300: '#F3E3B4',
  gold400: '#E0C176',
  gold400b: '#E8CD88',
  gold500: '#DDBE7B', // Accent on dark
  gold600: '#C2A15B', // Default gold (icons, checkmarks)
  gold700: '#B8934A',
  gold800: '#A9873F',

  // Text
  ink: '#17273D',
  body: '#4A5568',
  body2: '#5A6474',
  muted: '#6B7686',
  muted2: '#8A93A3',
  muted3: '#9AA3B2',

  // Surfaces
  bgTop: '#FBF9F5',
  bgTopAlt: '#FCFAF6',
  bgBottom: '#F4EFE5',
  bgBottomAlt: '#F5F0E6',
  card: '#FFFFFF',
  cardBottom: '#FDFAF4',
  border: '#ECE7DC',
  border2: '#E8E4DA',
  divider: '#F5F1E8',

  // Tints
  blueTintTop: '#F0F5FC',
  blueTintBottom: '#E4EDF8',
  parchmentTop: '#FCF7EA',
  parchmentBottom: '#F3E8CC',

  // Misc
  white: '#FFFFFF',
  dotInactive: '#D7D2C6',
  toggleOff: '#E4DFD3',
} as const;

/** Gradient color stop arrays for expo-linear-gradient */
export const gradients = {
  /** Header/Hero dark — approximation of radial-gradient(140% 120% at 80% 0%) */
  heroDark: ['#22497A', '#123156', '#0C2340'] as const,
  /** Splash background radial approximation */
  splash: ['#22497A', '#123156', '#0C2340', '#081729'] as const,
  /** Primary button: linear-gradient(160deg, #1B4270 0%, #0F2A4A 75%) */
  primaryButton: ['#1B4270', '#0F2A4A'] as const,
  /** Onboarding CTA: linear-gradient(115deg,#2E5285 0%, #16345A 45%, #0F2A4A 100%) */
  ctaBlue: ['#2E5285', '#16345A', '#0F2A4A'] as const,
  ctaBlueLocations: [0, 0.45, 1] as const,
  /** Gold CTA (Paywall): linear-gradient(135deg, #E8CD88 0%, #D2B26C 40%, #B08A42 100%) */
  ctaGold: ['#E8CD88', '#D2B26C', '#B08A42'] as const,
  ctaGoldLocations: [0, 0.4, 1] as const,
  /** Gold wordmark: linear-gradient(160deg,#F3E3B4, #DDBE7B 42%, #C2A15B 72%, #A9873F) */
  goldWordmark: ['#F3E3B4', '#DDBE7B', '#C2A15B', '#A9873F'] as const,
  goldWordmarkLocations: [0, 0.42, 0.72, 1] as const,
  /** Gold circle badge: linear-gradient(155deg,#E0C176 0%, #C9A55C 45%, #A9873F 100%) */
  goldBadge: ['#E0C176', '#C9A55C', '#A9873F'] as const,
  goldBadgeLocations: [0, 0.45, 1] as const,
  /** Light card: #FFFFFF → #FDFAF4 */
  card: ['#FFFFFF', '#FDFAF4'] as const,
  /** Screen light bg: #FCFAF6 → #F5F0E6 */
  screenBg: ['#FCFAF6', '#F5F0E6'] as const,
  /** Blue tint: #F0F5FC → #E4EDF8 */
  blueTint: ['#F0F5FC', '#E4EDF8'] as const,
  /** Parchment (daily content card): #FCF7EA → #F3E8CC */
  parchment: ['#FCF7EA', '#F3E8CC'] as const,
  /** Progress bar gold: #DDBE7B → #B8934A */
  goldBar: ['#DDBE7B', '#B8934A'] as const,
  /** Toggle active blue */
  toggleBlue: ['#1B4270', '#0F2A4A'] as const,
} as const;

/**
 * Multi-layer shadows from the spec, mapped to RN (single-shadow) + elevation.
 * Rule from spec: near shadow + far shadow + inset top highlight (premium glass feel).
 * RN supports one shadow per view — we use the dominant far shadow; wrap in two
 * views if the exact layering is critical.
 */
export const shadows = {
  card: {
    shadowColor: '#0F2A4A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.07,
    shadowRadius: 13,
    elevation: 4,
  },
  cardStrong: {
    shadowColor: '#0F2A4A',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.1,
    shadowRadius: 22,
    elevation: 7,
  },
  buttonBlue: {
    shadowColor: '#0F2A4A',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.4,
    shadowRadius: 17,
    elevation: 8,
  },
  ctaGold: {
    shadowColor: '#B8934A',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.45,
    shadowRadius: 20,
    elevation: 8,
  },
  floatChip: {
    shadowColor: '#0F2A4A',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.14,
    shadowRadius: 15,
    elevation: 6,
  },
} as const;

export const fonts = {
  /** Brand wordmark / onboarding titles */
  david: 'DavidLibre_700Bold',
  davidMedium: 'DavidLibre_500Medium',
  davidRegular: 'DavidLibre_400Regular',
  /** Core screen titles / card titles */
  frank: 'FrankRuhlLibre_700Bold',
  frankMedium: 'FrankRuhlLibre_500Medium',
  frankRegular: 'FrankRuhlLibre_400Regular',
  frankBlack: 'FrankRuhlLibre_900Black',
  /** UI / body */
  heebo: 'Heebo_400Regular',
  heeboLight: 'Heebo_300Light',
  heeboMedium: 'Heebo_500Medium',
  heeboSemi: 'Heebo_600SemiBold',
  heeboBold: 'Heebo_700Bold',
  heeboXBold: 'Heebo_800ExtraBold',
} as const;

export const typography = {
  wordmarkSplash: { fontFamily: fonts.david, fontSize: 52, letterSpacing: 1 },
  wordmarkInline: { fontFamily: fonts.david, fontSize: 18, color: colors.blue700 },
  onboardingTitle: { fontFamily: fonts.david, fontSize: 31, lineHeight: 39, color: colors.ink },
  screenTitle: { fontFamily: fonts.frank, fontSize: 28, lineHeight: 36, color: colors.ink },
  cardTitle: { fontFamily: fonts.frank, fontSize: 18, lineHeight: 24, color: colors.ink },
  body: { fontFamily: fonts.heebo, fontSize: 14.5, lineHeight: 22, color: colors.body },
  bodyLight: { fontFamily: fonts.heeboLight, fontSize: 15, lineHeight: 24, color: colors.muted },
  secondary: { fontFamily: fonts.heebo, fontSize: 12, lineHeight: 17, color: colors.muted2 },
  time: { fontFamily: fonts.heeboBold, fontSize: 16.5, color: colors.blue700 },
} as const;

export const radii = {
  button: 16,
  buttonLg: 18,
  card: 18,
  cardLg: 22,
  chip: 99,
  headerBottom: 30,
  input: 14,
} as const;

export const spacing = {
  screenX: 24,
  cardGap: 14,
  safeTop: 70,
} as const;

export const layout = {
  buttonHeight: 56,
  toggleWidth: 46,
  toggleHeight: 27,
  toggleKnob: 22,
  tabBarHeight: 78,
} as const;
