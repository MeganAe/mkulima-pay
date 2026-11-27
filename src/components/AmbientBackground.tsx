import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Stop, Rect } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useAppTheme } from '../theme/tokens';

export function AmbientBackground() {
  const { colors } = useAppTheme();
  const reducedMotion = useReducedMotion();

  const orb1X = useSharedValue(0);
  const orb1Y = useSharedValue(0);
  const orb1Opacity = useSharedValue(0.85);

  const orb2X = useSharedValue(0);
  const orb2Y = useSharedValue(0);

  const sweepX = useSharedValue(-160);

  useEffect(() => {
    if (reducedMotion) return;

    orb1X.value = withRepeat(
      withSequence(
        withTiming(24, { duration: 7500, easing: Easing.inOut(Easing.sin) }),
        withTiming(-14, { duration: 7500, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );
    orb1Y.value = withRepeat(
      withSequence(
        withTiming(18, { duration: 9000, easing: Easing.inOut(Easing.sin) }),
        withTiming(-12, { duration: 9000, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );
    orb1Opacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 5500, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.55, { duration: 5500, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );

    orb2X.value = withRepeat(
      withSequence(
        withTiming(-22, { duration: 8500, easing: Easing.inOut(Easing.sin) }),
        withTiming(18, { duration: 8500, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );
    orb2Y.value = withRepeat(
      withSequence(
        withTiming(-20, { duration: 10000, easing: Easing.inOut(Easing.sin) }),
        withTiming(14, { duration: 10000, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );

    sweepX.value = withRepeat(
      withTiming(420, { duration: 9500, easing: Easing.inOut(Easing.quad) }),
      -1,
      false
    );
  }, [orb1X, orb1Y, orb1Opacity, orb2X, orb2Y, sweepX, reducedMotion]);

  const orb1Style = useAnimatedStyle(() => ({
    opacity: orb1Opacity.value,
    transform: [{ translateX: orb1X.value }, { translateY: orb1Y.value }],
  }));

  const orb2Style = useAnimatedStyle(() => ({
    transform: [{ translateX: orb2X.value }, { translateY: orb2Y.value }],
  }));

  const sweepStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: sweepX.value }, { rotate: '-22deg' }],
  }));

  const emeraldGlow = colors.isDark ? '#16C94A' : '#2E7D32';
  const goldGlow = colors.isDark ? '#E6B832' : '#A87900';

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={[colors.background, colors.backgroundSecondary, colors.background]}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Top-right soft emerald atmospheric light */}
      <Animated.View style={[styles.orbTopRight, orb1Style]}>
        <Svg width={320} height={320} viewBox="0 0 320 320">
          <Defs>
            <RadialGradient id="emeraldOrb" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={emeraldGlow} stopOpacity={colors.isDark ? 0.16 : 0.1} />
              <Stop offset="55%" stopColor={emeraldGlow} stopOpacity={colors.isDark ? 0.05 : 0.03} />
              <Stop offset="100%" stopColor={emeraldGlow} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="320" height="320" fill="url(#emeraldOrb)" />
        </Svg>
      </Animated.View>

      {/* Bottom-left subtle warm gold ambient light */}
      <Animated.View style={[styles.orbBottomLeft, orb2Style]}>
        <Svg width={300} height={300} viewBox="0 0 300 300">
          <Defs>
            <RadialGradient id="goldOrb" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={goldGlow} stopOpacity={colors.isDark ? 0.11 : 0.07} />
              <Stop offset="60%" stopColor={goldGlow} stopOpacity={colors.isDark ? 0.03 : 0.02} />
              <Stop offset="100%" stopColor={goldGlow} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="300" height="300" fill="url(#goldOrb)" />
        </Svg>
      </Animated.View>

      {/* Subtle sweeping light beam */}
      {!reducedMotion && (
        <Animated.View style={[styles.lightSweep, sweepStyle]}>
          <LinearGradient
            colors={[
              'transparent',
              colors.isDark ? 'rgba(22, 201, 74, 0.045)' : 'rgba(27, 94, 32, 0.03)',
              'transparent',
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  orbTopRight: {
    position: 'absolute',
    top: -90,
    right: -85,
    width: 320,
    height: 320,
  },
  orbBottomLeft: {
    position: 'absolute',
    bottom: -70,
    left: -95,
    width: 300,
    height: 300,
  },
  lightSweep: {
    position: 'absolute',
    top: -120,
    bottom: -120,
    width: 140,
  },
});
