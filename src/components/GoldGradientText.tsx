/**
 * GoldGradientText — the gold wordmark gradient (background-clip:text in the
 * design) implemented with SVG text + linear gradient fill.
 */
import React from 'react';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import { fonts } from '../constants/theme';

interface GoldGradientTextProps {
  text: string;
  fontSize: number;
  fontFamily?: string;
  width?: number;
  letterSpacing?: number;
}

export const GoldGradientText = ({
  text,
  fontSize,
  fontFamily = fonts.david,
  width,
  letterSpacing = 0.5,
}: GoldGradientTextProps) => {
  const estWidth = width ?? Math.ceil(text.length * fontSize * 0.72) + 20;
  const height = Math.ceil(fontSize * 1.45);
  return (
    <Svg width={estWidth} height={height}>
      <Defs>
        <SvgLinearGradient id="goldGrad" x1="0%" y1="0%" x2="30%" y2="100%">
          <Stop offset="0" stopColor="#F3E3B4" />
          <Stop offset="0.42" stopColor="#DDBE7B" />
          <Stop offset="0.72" stopColor="#C2A15B" />
          <Stop offset="1" stopColor="#A9873F" />
        </SvgLinearGradient>
      </Defs>
      <SvgText
        x={estWidth / 2}
        y={fontSize * 1.05}
        fontSize={fontSize}
        fontFamily={fontFamily}
        fontWeight="700"
        fill="url(#goldGrad)"
        textAnchor="middle"
        letterSpacing={letterSpacing}
      >
        {text}
      </SvgText>
    </Svg>
  );
};
