import React from 'react';
import Svg, { Path, Circle, Ellipse } from 'react-native-svg';
import { CropType } from '../types';

interface CropIllustrationProps {
  crop: CropType;
  size?: number;
}

export function CropIllustration({ crop, size = 40 }: CropIllustrationProps) {
  switch (crop) {
    case 'maize':
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <Path d="M24 10C18 10 16 20 18 32C20 35 28 35 30 32C32 20 30 10 24 10Z" fill="#E6B832" />
          <Path d="M12 24C14 32 18 38 24 40C20 33 17 28 12 24Z" fill="#16C94A" />
          <Path d="M36 24C34 32 30 38 24 40C28 33 31 28 36 24Z" fill="#087C32" />
          <Path d="M24 6V10" stroke="#E6B832" strokeWidth="2.5" strokeLinecap="round" />
        </Svg>
      );
    case 'cassava':
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <Path d="M24 18V8M24 12L16 8M24 14L32 9" stroke="#16C94A" strokeWidth="2.8" strokeLinecap="round" />
          <Path d="M14 28C14 23 19 20 24 20C29 20 34 23 34 28C34 33 28 38 24 38C20 38 14 33 14 28Z" fill="#A87900" />
          <Path d="M18 34C21 30 27 30 30 34" stroke="#E6B832" strokeWidth="2" strokeLinecap="round" />
        </Svg>
      );
    case 'beans':
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <Path d="M12 34C14 20 22 12 36 12C34 26 26 34 12 34Z" fill="#087C32" />
          <Circle cx="20" cy="26" r="3.5" fill="#E6B832" />
          <Circle cx="26" cy="21" r="3.5" fill="#E6B832" />
          <Circle cx="31" cy="16" r="3" fill="#7CFA27" />
        </Svg>
      );
    case 'rice':
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <Path d="M24 40C24 28 20 18 14 10" stroke="#16C94A" strokeWidth="2.5" strokeLinecap="round" />
          <Path d="M24 40C25 28 29 19 35 12" stroke="#087C32" strokeWidth="2.5" strokeLinecap="round" />
          <Ellipse cx="15" cy="15" rx="3" ry="5" transform="rotate(-25 15 15)" fill="#E6B832" />
          <Ellipse cx="20" cy="21" rx="3" ry="5" transform="rotate(-15 20 21)" fill="#E6B832" />
          <Ellipse cx="33" cy="16" rx="3" ry="5" transform="rotate(25 33 16)" fill="#E6B832" />
        </Svg>
      );
    case 'coffee':
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <Path d="M12 18C18 12 26 12 32 18C26 24 18 24 12 18Z" fill="#16C94A" />
          <Circle cx="21" cy="30" r="6.5" fill="#C94A38" />
          <Circle cx="31" cy="26" r="6" fill="#E6B832" />
          <Path d="M21 24V36" stroke="#06130D" strokeWidth="1.8" strokeLinecap="round" />
        </Svg>
      );
    case 'banana':
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <Path d="M12 30C18 38 32 36 38 18C32 24 22 28 12 30Z" fill="#E6B832" />
          <Path d="M14 23C18 28 28 26 33 13C28 18 20 21 14 23Z" fill="#7CFA27" />
        </Svg>
      );
    case 'other':
    default:
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <Path d="M24 38V20" stroke="#16C94A" strokeWidth="3" strokeLinecap="round" />
          <Path d="M24 22C16 22 12 16 14 10C20 10 24 14 24 22Z" fill="#16C94A" />
          <Path d="M24 24C32 24 36 18 34 12C28 12 24 16 24 24Z" fill="#E6B832" />
        </Svg>
      );
  }
}
