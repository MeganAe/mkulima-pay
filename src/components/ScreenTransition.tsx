import React, { useEffect, useRef } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { useIsFocused, usePathname, useSegments } from 'expo-router';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  M3_SPRINGS,
  consumeTabTransitionDirection,
  resolveTabIndex,
} from '../theme/motion';

interface ScreenTransitionProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function ScreenTransition({ children, style }: ScreenTransitionProps) {
  const isFocused = useIsFocused();
  const pathname = usePathname();
  const segments = useSegments();
  const reducedMotion = useReducedMotion();

  const tabIndex = resolveTabIndex(pathname, segments);
  const isTabScreen = tabIndex !== null;

  const opacity = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);

  const hasMountedRef = useRef(false);

  // Opening views (Stack screens, auth views, pushed screens)
  useEffect(() => {
    if (isTabScreen) return;

    if (reducedMotion) {
      opacity.value = 0.7;
      opacity.value = withTiming(1, { duration: 150, easing: Easing.out(Easing.quad) });
      return;
    }

    opacity.value = 0;
    translateY.value = 22;
    translateX.value = 0;
    scale.value = 0.978;

    opacity.value = withTiming(1, { duration: 190, easing: Easing.out(Easing.cubic) });
    translateY.value = withSpring(0, M3_SPRINGS.viewEnter);
    scale.value = withSpring(1, M3_SPRINGS.viewEnter);
  }, [isTabScreen, reducedMotion, opacity, translateX, translateY, scale]);

  // Fluid directional spring transitions when switching between tabs
  useEffect(() => {
    if (!isTabScreen || !isFocused || tabIndex === null) return;

    const direction = consumeTabTransitionDirection(tabIndex);

    if (reducedMotion) {
      opacity.value = 0.78;
      opacity.value = withTiming(1, { duration: 120 });
      hasMountedRef.current = true;
      return;
    }

    if (!hasMountedRef.current && direction === 0) {
      hasMountedRef.current = true;
      opacity.value = 0;
      translateY.value = 14;
      scale.value = 0.985;

      opacity.value = withTiming(1, { duration: 180, easing: Easing.out(Easing.cubic) });
      translateY.value = withSpring(0, M3_SPRINGS.tabSwitch);
      scale.value = withSpring(1, M3_SPRINGS.tabSwitch);
      return;
    }

    hasMountedRef.current = true;
    const horizontalOffset = direction === 0 ? 0 : direction * 24;

    opacity.value = 0.45;
    translateX.value = horizontalOffset;
    translateY.value = direction === 0 ? 10 : 0;
    scale.value = 0.985;

    opacity.value = withTiming(1, { duration: 170, easing: Easing.out(Easing.cubic) });
    translateX.value = withSpring(0, M3_SPRINGS.tabSwitch);
    translateY.value = withSpring(0, M3_SPRINGS.tabSwitch);
    scale.value = withSpring(1, M3_SPRINGS.tabSwitch);
  }, [isTabScreen, isFocused, tabIndex, reducedMotion, opacity, translateX, translateY, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}

interface SpringModalCardProps {
  children: React.ReactNode;
  visible: boolean;
  style?: StyleProp<ViewStyle>;
}

export function SpringModalCard({ children, visible, style }: SpringModalCardProps) {
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(22);
  const scale = useSharedValue(0.94);

  useEffect(() => {
    if (!visible) return;

    if (reducedMotion) {
      opacity.value = 1;
      translateY.value = 0;
      scale.value = 1;
      return;
    }

    opacity.value = 0;
    translateY.value = 22;
    scale.value = 0.94;

    opacity.value = withTiming(1, { duration: 160, easing: Easing.out(Easing.cubic) });
    translateY.value = withSpring(0, M3_SPRINGS.modalPop);
    scale.value = withSpring(1, M3_SPRINGS.modalPop);
  }, [visible, reducedMotion, opacity, translateY, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}
