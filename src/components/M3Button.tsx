import React from 'react';
import { Pressable, Text, StyleSheet, ViewStyle, ActivityIndicator } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  useReducedMotion,
} from 'react-native-reanimated';
import { EXPRESSIVE_RADII, FONTS, useAppTheme } from '../theme/tokens';

export type M3ButtonVariant = 'primary' | 'tonal' | 'outline' | 'danger' | 'ghost';

interface M3ButtonProps {
  label: string;
  onPress: () => void;
  variant?: M3ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
  accessibilityLabel?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function M3Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  icon,
  style,
  accessibilityLabel,
}: M3ButtonProps) {
  const { colors, scale } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const pressed = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => {
    const targetScale = pressed.value ? 0.97 : 1;
    const targetRadius = pressed.value
      ? EXPRESSIVE_RADII.buttonPressed
      : EXPRESSIVE_RADII.buttonRest;

    return {
      transform: [
        {
          scale: reducedMotion
            ? withTiming(targetScale, { duration: 100 })
            : withSpring(targetScale, { damping: 14, stiffness: 280 }),
        },
      ],
      borderRadius: reducedMotion
        ? targetRadius
        : withSpring(targetRadius, { damping: 15, stiffness: 240 }),
    };
  });

  const bgColor = (() => {
    if (disabled) return colors.cardSecondary;
    switch (variant) {
      case 'primary':
        return colors.primary;
      case 'tonal':
        return colors.primarySubtle;
      case 'danger':
        return colors.errorSubtle;
      case 'outline':
      case 'ghost':
        return 'transparent';
    }
  })();

  const textColor = (() => {
    if (disabled) return colors.textDisabled;
    switch (variant) {
      case 'primary':
        return colors.onPrimary;
      case 'tonal':
        return colors.isDark ? colors.primaryBright : colors.primary;
      case 'danger':
        return colors.error;
      case 'outline':
      case 'ghost':
        return colors.text;
    }
  })();

  const borderStyle: ViewStyle =
    variant === 'outline'
      ? { borderWidth: 1.5, borderColor: disabled ? colors.borderSubtle : colors.border }
      : variant === 'danger'
      ? { borderWidth: 1, borderColor: colors.error }
      : {};

  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={disabled || loading}
      onPressIn={() => {
        pressed.value = 1;
      }}
      onPressOut={() => {
        pressed.value = 0;
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: disabled || loading }}
      style={[
        styles.base,
        { backgroundColor: bgColor },
        borderStyle,
        animatedStyle,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <>
          {icon}
          <Text
            numberOfLines={1}
            style={[
              styles.label,
              {
                color: textColor,
                fontSize: Math.round(15 * scale),
              },
            ]}
          >
            {label}
          </Text>
        </>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: 22,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  label: {
    fontFamily: FONTS.bodySemiBold,
    letterSpacing: 0.2,
  },
});
