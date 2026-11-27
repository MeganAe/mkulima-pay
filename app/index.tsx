import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  useReducedMotion,
} from 'react-native-reanimated';
import { BrandLogo } from '../src/components/BrandLogo';
import { FONTS, useAppTheme } from '../src/theme/tokens';
import { useAppStore } from '../src/store/useAppStore';

export default function SplashRoute() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const onboardingCompleted = useAppStore((s) => s.onboardingCompleted);
  const user = useAppStore((s) => s.user);
  const hydrated = useAppStore((s) => s.hydrated);

  const scaleAnim = useSharedValue(0.84);
  const opacityAnim = useSharedValue(0);

  useEffect(() => {
    opacityAnim.value = withTiming(1, { duration: 400 });
    scaleAnim.value = reducedMotion
      ? withTiming(1, { duration: 250 })
      : withSpring(1, { damping: 12, stiffness: 160 });
  }, [opacityAnim, scaleAnim, reducedMotion]);

  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      if (!onboardingCompleted) {
        router.replace('/(auth)/onboarding');
      } else if (!user) {
        router.replace('/(auth)/login');
      } else {
        router.replace('/(tabs)');
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [hydrated, onboardingCompleted, user, router]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacityAnim.value,
    transform: [{ scale: scaleAnim.value }],
  }));

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Animated.View style={[styles.center, animStyle]}>
        <BrandLogo size={88} />
        <Text style={[styles.title, { color: colors.text }]}>Mkulima Pay</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Identité & Microcrédit Agricole · RDC
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  center: {
    alignItems: 'center',
    gap: 14,
  },
  title: {
    fontFamily: FONTS.displayExtraBold,
    fontSize: 32,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 14,
  },
});
