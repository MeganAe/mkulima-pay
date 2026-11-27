import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  useSharedValue,
  withSpring,
  useAnimatedProps,
  useReducedMotion,
  withTiming,
} from 'react-native-reanimated';
import { FONTS, useAppTheme } from '../theme/tokens';
import { RiskLevel } from '../types';

const AnimatedPath = Animated.createAnimatedComponent(Path);

interface RiskGaugeProps {
  score: number;
  riskLevel: RiskLevel;
  label: string;
  riskLabel: string;
}

export function RiskGauge({ score, riskLevel, label, riskLabel }: RiskGaugeProps) {
  const { colors, scale } = useAppTheme();
  const reducedMotion = useReducedMotion();

  const size = 210;
  const strokeWidth = 16;
  const radius = (size - strokeWidth) / 2;
  const cx = size / 2;
  const cy = size / 2 + 8;
  const arcLength = Math.PI * radius;

  const progress = useSharedValue(0);

  useEffect(() => {
    const target = Math.max(0.05, Math.min(1, score / 100));
    progress.value = reducedMotion
      ? withTiming(target, { duration: 200 })
      : withSpring(target, { damping: 15, stiffness: 120 });
  }, [score, progress, reducedMotion]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: arcLength * (1 - progress.value),
  }));

  const arcColor =
    riskLevel === 'LOW' ? colors.primary : riskLevel === 'MEDIUM' ? colors.gold : colors.error;

  const d = `M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`;

  return (
    <View style={styles.container}>
      <Svg width={size} height={size / 2 + 24}>
        <Path
          d={d}
          stroke={colors.cardSecondary}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
        />
        <AnimatedPath
          d={d}
          stroke={arcColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${arcLength} ${arcLength}`}
          animatedProps={animatedProps}
        />
      </Svg>

      <View style={styles.centerOverlay}>
        <Text
          style={[
            styles.scoreNumber,
            { color: colors.text, fontSize: Math.round(36 * scale) },
          ]}
        >
          {score}
          <Text style={[styles.scoreUnit, { color: colors.textSecondary, fontSize: Math.round(16 * scale) }]}>
            /100
          </Text>
        </Text>
        <Text
          style={[
            styles.riskLabel,
            { color: arcColor, fontSize: Math.round(14 * scale) },
          ]}
        >
          {riskLabel}
        </Text>
        <Text
          style={[
            styles.caption,
            { color: colors.textSecondary, fontSize: Math.round(12 * scale) },
          ]}
        >
          {label}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  centerOverlay: {
    alignItems: 'center',
    marginTop: -62,
  },
  scoreNumber: {
    fontFamily: FONTS.displayExtraBold,
    fontVariant: ['tabular-nums'],
  },
  scoreUnit: {
    fontFamily: FONTS.bodyMedium,
  },
  riskLabel: {
    fontFamily: FONTS.displaySemiBold,
    marginTop: 2,
  },
  caption: {
    fontFamily: FONTS.bodyRegular,
    marginTop: 2,
  },
});
