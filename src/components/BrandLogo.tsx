import React from 'react';
import Svg, { Path, Circle } from 'react-native-svg';

interface BrandLogoProps {
  size?: number;
}

export function BrandLogo({ size = 56 }: BrandLogoProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      {/* Gold coin outer crescent */}
      <Circle
        cx="34"
        cy="32"
        r="22"
        stroke="#E6B832"
        strokeWidth="5"
        strokeDasharray="96 42"
        strokeLinecap="round"
      />
      {/* Vibrant AgriTech leaf */}
      <Path
        d="M14 48C14 31 24 18 42 16C42 32 33 44 17 48"
        fill="#16C94A"
      />
      {/* Leaf central vein */}
      <Path
        d="M16 47C23 38 30 29 39 20"
        stroke="#06130D"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </Svg>
  );
}
