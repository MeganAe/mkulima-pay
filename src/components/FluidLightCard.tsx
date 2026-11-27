import React, { useEffect } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { EXPRESSIVE_RADII, useAppTheme } from '../theme/tokens';

interface FluidLightCardProps {
  children: React.ReactNode;
  delay?: number;
  style?: ViewStyle;
}

export function FluidLightCard({ children, delay = 0, style }: FluidLightCardProps) {
  const { colors } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const sheenX = useSharedValue(-220);

  useEffect(() => {
    if (reducedMotion) return;
    sheenX.value = withRepeat(
      withTiming(460, { duration: 4800, easing: Easing.inOut(Easing.ease) }),
      -1,
      false
    );
  }, [sheenX, reducedMotion]);

  const sheenStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: sheenX.value }, { rotate: '18deg' }],
  }));

  return (
    <Animated.View
      entering={reducedMotion ? undefined : FadeInDown.delay(delay).duration(360).springify().damping(18)}
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.borderSubtle,
        },
        style,
      ]}
    >
      {/* Subtle top-edge luminous hairline */}
      <LinearGradient
        colors={[
          'transparent',
          colors.isDark ? 'rgba(124, 250, 39, 0.28)' : 'rgba(27, 94, 32, 0.16)',
          'transparent',
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.topLightEdge}
      />

      {/* Fluid light sheen gliding quietly across card surface */}
      {!reducedMotion && (
        <Animated.View pointerEvents="none" style={[styles.sheen, sheenStyle]}>
          <LinearGradient
            colors={[
              'transparent',
              colors.isDark ? 'rgba(244, 248, 244, 0.04)' : 'rgba(27, 94, 32, 0.03)',
              'transparent',
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      )}

      <View style={styles.inner}>{children}</View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderTopLeftRadius: EXPRESSIVE_RADII.leafTopLeft,
    borderBottomRightRadius: EXPRESSIVE_RADII.leafBottomRight,
    borderTopRightRadius: 12,
    borderBottomLeftRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  topLightEdge: {
    position: 'absolute',
    top: 0,
    left: 12,
    right: 12,
    height: 1.5,
  },
  sheen: {
    position: 'absolute',
    top: -40,
    bottom: -40,
    width: 110,
  },
  inner: {
    padding: 20,
  },
});
