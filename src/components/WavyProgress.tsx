import React, { useEffect, useState } from 'react';
import { View, StyleSheet, LayoutChangeEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
} from 'react-native-reanimated';
import { useAppTheme } from '../theme/tokens';

interface WavyProgressProps {
  /** Progress between 0 and 1 */
  progress: number;
  height?: number;
  indeterminate?: boolean;
}

function buildWavePath(width: number, height: number, amplitude: number, cycles: number): string {
  if (width <= 0) return '';
  const midY = height / 2;
  const step = Math.max(4, width / (cycles * 8));
  let d = `M 0 ${midY}`;
  for (let x = 0; x <= width; x += step) {
    const angle = (x / width) * Math.PI * 2 * cycles;
    const y = midY + Math.sin(angle) * amplitude;
    d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

export function WavyProgress({
  progress,
  height = 14,
  indeterminate = false,
}: WavyProgressProps) {
  const { colors } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const [width, setWidth] = useState(240);
  const phase = useSharedValue(0);

  const clamped = Math.max(0.04, Math.min(1, progress));

  useEffect(() => {
    if (reducedMotion) return;
    phase.value = withRepeat(
      withTiming(1, { duration: 1600, easing: Easing.linear }),
      -1,
      false
    );
  }, [phase, reducedMotion]);

  const activeWaveStyle = useAnimatedStyle(() => {
    if (reducedMotion) return {};
    return {
      transform: [{ translateX: -phase.value * 28 }],
    };
  });

  const handleLayout = (e: LayoutChangeEvent) => {
    const measured = e.nativeEvent.layout.width;
    if (measured > 0) setWidth(measured);
  };

  const activeWidth = indeterminate ? width * 0.45 : width * clamped;
  const wavePath = buildWavePath(width + 40, height, 3.2, Math.max(6, Math.round(width / 26)));

  return (
    <View
      style={[styles.container, { height }]}
      onLayout={handleLayout}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
    >
      {/* Track background */}
      <View
        style={[
          styles.track,
          {
            backgroundColor: colors.cardSecondary,
          },
        ]}
      />

      {/* Wavy active stroke clipped to activeWidth */}
      <View style={[styles.clip, { width: activeWidth, height }]}>
        <Animated.View style={[activeWaveStyle, { width: width + 40, height }]}>
          <Svg width={width + 40} height={height}>
            <Path
              d={wavePath}
              stroke={colors.primary}
              strokeWidth={3.5}
              strokeLinecap="round"
              fill="none"
            />
          </Svg>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  track: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 4,
    borderRadius: 4,
  },
  clip: {
    overflow: 'hidden',
  },
});
