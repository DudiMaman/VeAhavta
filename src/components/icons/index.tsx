/**
 * SVG icon library — thin-stroke (1.4–1.8px) line icons per the design spec.
 * All icons accept size + color; stroke weight stays thin for the premium feel.
 */
import React from 'react';
import Svg, { Path, Polygon, Circle, Rect, Line } from 'react-native-svg';
import { colors } from '../../constants/theme';

export interface IconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
}

const D = { size: 24, color: colors.blue700, strokeWidth: 1.6 };

/** מגן דוד — two overlapping triangles, the brand mark */
export const StarOfDavidIcon = ({ size = D.size, color = colors.gold600, strokeWidth = 1.4 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Polygon points="12,2.6 20.2,16.8 3.8,16.8" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
    <Polygon points="12,21.4 3.8,7.2 20.2,7.2" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
  </Svg>
);

export const SunIcon = ({ size = D.size, color = colors.gold600, strokeWidth = 1.7 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx="12" cy="12" r="4.4" fill="none" stroke={color} strokeWidth={strokeWidth} />
    <Path
      d="M12 2.5v2.8M12 18.7v2.8M2.5 12h2.8M18.7 12h2.8M4.9 4.9l2 2M17.1 17.1l2 2M19.1 4.9l-2 2M6.9 17.1l-2 2"
      fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round"
    />
  </Svg>
);

export const MoonIcon = ({ size = D.size, color = D.color, strokeWidth = 1.6 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
  </Svg>
);

export const BellIcon = ({ size = D.size, color = D.color, strokeWidth = 1.7 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M6.5 16v-5.5a5.5 5.5 0 0 1 11 0V16l1.6 2.6H4.9L6.5 16z" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
    <Path d="M10.2 21a2 2 0 0 0 3.6 0" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const CandleIcon = ({ size = D.size, color = D.color, strokeWidth = 1.6 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 2.6c1.4 1.7 2.2 2.9 2.2 4a2.2 2.2 0 1 1-4.4 0c0-1.1.8-2.3 2.2-4z" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
    <Path d="M10 11h4v10h-4z" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
    <Path d="M12 8.8V11" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const BookIcon = ({ size = D.size, color = D.color, strokeWidth = 1.6 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 5.6C10.6 4.4 8.6 3.8 6 3.8c-1 0-2 .1-3 .35V19.2c1-.25 2-.35 3-.35 2.6 0 4.6.6 6 1.75 1.4-1.15 3.4-1.75 6-1.75 1 0 2 .1 3 .35V4.15c-1-.25-2-.35-3-.35-2.6 0-4.6.6-6 1.8z" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
    <Path d="M12 5.6v15" fill="none" stroke={color} strokeWidth={strokeWidth} />
  </Svg>
);

export const ScrollIcon = ({ size = D.size, color = D.color, strokeWidth = 1.6 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M7 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
    <Path d="M7 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2 2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
    <Path d="M12 9h5M12 13h5" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const PinIcon = ({ size = D.size, color = D.color, strokeWidth = 1.6 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 21.5s-7-6.1-7-11.2a7 7 0 0 1 14 0c0 5.1-7 11.2-7 11.2z" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
    <Circle cx="12" cy="10.1" r="2.6" fill="none" stroke={color} strokeWidth={strokeWidth} />
  </Svg>
);

export const ClockIcon = ({ size = D.size, color = D.color, strokeWidth = 1.6 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx="12" cy="12" r="8.6" fill="none" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M12 7.4V12l3 2.2" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const StarIcon = ({ size = D.size, color = colors.gold600, strokeWidth = 1.5, filled = false }: IconProps & { filled?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M12 3.2l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L12 16.7l-5.3 2.8 1.1-5.9L3.4 9.5l6-.8L12 3.2z"
      fill={filled ? color : 'none'} stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round"
    />
  </Svg>
);

export const SparkleIcon = ({ size = D.size, color = colors.gold500, strokeWidth = 1.5 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 4l1.8 5.2L19 11l-5.2 1.8L12 18l-1.8-5.2L5 11l5.2-1.8L12 4z" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
  </Svg>
);

export const CheckIcon = ({ size = D.size, color = colors.white, strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M5 12.5l4.4 4.4L19 7.5" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const CloseIcon = ({ size = D.size, color = D.color, strokeWidth = 1.8 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M6 6l12 12M18 6L6 18" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

/** חץ "אחורה" ב-RTL מצביע ימינה */
export const ChevronRightIcon = ({ size = D.size, color = D.color, strokeWidth = 1.8 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M9.5 5.5L16 12l-6.5 6.5" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/** חץ "קדימה" ב-RTL מצביע שמאלה */
export const ChevronLeftIcon = ({ size = D.size, color = D.color, strokeWidth = 1.8 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M14.5 5.5L8 12l6.5 6.5" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const ChevronDownIcon = ({ size = D.size, color = D.color, strokeWidth = 1.8 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M5.5 9.5L12 16l6.5-6.5" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const SearchIcon = ({ size = D.size, color = D.color, strokeWidth = 1.6 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx="11" cy="11" r="6.4" fill="none" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M15.8 15.8L20.5 20.5" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const GpsIcon = ({ size = D.size, color = D.color, strokeWidth = 1.6 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx="12" cy="12" r="6.6" fill="none" stroke={color} strokeWidth={strokeWidth} />
    <Circle cx="12" cy="12" r="2" fill={color} />
    <Path d="M12 2.4v3M12 18.6v3M2.4 12h3M18.6 12h3" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const HomeIcon = ({ size = D.size, color = D.color, strokeWidth = 1.6 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M4 10.4L12 3.6l8 6.8V20a1.2 1.2 0 0 1-1.2 1.2H5.2A1.2 1.2 0 0 1 4 20v-9.6z" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
    <Path d="M9.5 21v-6.4h5V21" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
  </Svg>
);

export const CalendarIcon = ({ size = D.size, color = D.color, strokeWidth = 1.6 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x="3.6" y="5.4" width="16.8" height="15" rx="2.4" fill="none" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M3.6 9.8h16.8M8 3v4M16 3v4" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const GearIcon = ({ size = D.size, color = D.color, strokeWidth = 1.5 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx="12" cy="12" r="3.1" fill="none" stroke={color} strokeWidth={strokeWidth} />
    <Path
      d="M19.2 12a7.2 7.2 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.4 7.4 0 0 0-2.1-1.2L14.2 3h-4l-.4 2.6a7.4 7.4 0 0 0-2.1 1.2l-2.4-1-2 3.4 2 1.6a7.2 7.2 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.4 7.4 0 0 0 2.1 1.2l.4 2.6h4l.4-2.6a7.4 7.4 0 0 0 2.1-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z"
      fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round"
    />
  </Svg>
);

export const UserIcon = ({ size = D.size, color = D.color, strokeWidth = 1.6 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx="12" cy="8.2" r="4" fill="none" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M4.5 20.5c1.3-3.4 4.1-5.2 7.5-5.2s6.2 1.8 7.5 5.2" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const GlobeIcon = ({ size = D.size, color = D.color, strokeWidth = 1.5 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx="12" cy="12" r="8.6" fill="none" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M3.4 12h17.2M12 3.4c2.3 2.3 3.4 5.2 3.4 8.6s-1.1 6.3-3.4 8.6c-2.3-2.3-3.4-5.2-3.4-8.6s1.1-6.3 3.4-8.6z" fill="none" stroke={color} strokeWidth={strokeWidth} />
  </Svg>
);

export const ShareIcon = ({ size = D.size, color = D.color, strokeWidth = 1.6 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 3.5v11M8.2 6.8L12 3.2l3.8 3.6" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M6 11H5a1.6 1.6 0 0 0-1.6 1.6v6.2A1.6 1.6 0 0 0 5 20.4h14a1.6 1.6 0 0 0 1.6-1.6v-6.2A1.6 1.6 0 0 0 19 11h-1" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const BookmarkIcon = ({ size = D.size, color = D.color, strokeWidth = 1.6, filled = false }: IconProps & { filled?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M6.5 3.8h11a.7.7 0 0 1 .7.7v16l-6.2-3.9-6.2 3.9v-16a.7.7 0 0 1 .7-.7z" fill={filled ? color : 'none'} stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
  </Svg>
);

export const LockIcon = ({ size = D.size, color = D.color, strokeWidth = 1.6 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x="5" y="10.5" width="14" height="10" rx="2.2" fill="none" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Circle cx="12" cy="15.5" r="1.4" fill={color} />
  </Svg>
);

export const CrownIcon = ({ size = D.size, color = colors.gold600, strokeWidth = 1.5 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M4 17.5L3 7.5l5 3.6L12 5l4 6.1 5-3.6-1 10H4z" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
    <Path d="M4.5 20.2h15" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const HeartIcon = ({ size = D.size, color = D.color, strokeWidth = 1.6 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 20.4S4 15 4 9.6A4.4 4.4 0 0 1 8.4 5.2c1.5 0 2.8.7 3.6 1.9a4.4 4.4 0 0 1 8 2.5c0 5.4-8 10.8-8 10.8z" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
  </Svg>
);

export const PlusIcon = ({ size = D.size, color = D.color, strokeWidth = 1.8 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 5v14M5 12h14" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const MailIcon = ({ size = D.size, color = D.color, strokeWidth = 1.6 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x="3.4" y="5.4" width="17.2" height="13.6" rx="2.2" fill="none" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M4.2 7l7.8 6 7.8-6" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
  </Svg>
);

export const EyeIcon = ({ size = D.size, color = D.color, strokeWidth = 1.5, off = false }: IconProps & { off?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M2.6 12S6 5.8 12 5.8 21.4 12 21.4 12 18 18.2 12 18.2 2.6 12 2.6 12z" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
    <Circle cx="12" cy="12" r="2.8" fill="none" stroke={color} strokeWidth={strokeWidth} />
    {off && <Line x1="4.5" y1="19.5" x2="19.5" y2="4.5" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />}
  </Svg>
);

export const LogoutIcon = ({ size = D.size, color = D.color, strokeWidth = 1.6 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M14.5 8V5.6A1.6 1.6 0 0 0 12.9 4H5.6A1.6 1.6 0 0 0 4 5.6v12.8A1.6 1.6 0 0 0 5.6 20h7.3a1.6 1.6 0 0 0 1.6-1.6V16" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Path d="M9.5 12H21M17.5 8.5L21 12l-3.5 3.5" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
