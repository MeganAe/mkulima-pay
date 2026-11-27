import React from 'react';
import { View, StyleSheet, ViewStyle, Pressable } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  useReducedMotion,
} from 'react-native-reanimated';
import { EXPRESSIVE_RADII, useAppTheme } from '../theme/tokens';

export type M3CardShape = 'standard' | 'leaf' | 'pebble';

interface M3CardProps {
  children: React.ReactNode;
  shape?: M3CardShape;
  tonal?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  style?: ViewStyle;
  accessibilityLabel?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function getShapeRadii(shape: M3CardShape): ViewStyle {
  switch (shape) {
    case 'leaf':
      return {
        borderTopLeftRadius: EXPRESSIVE_RADII.leafTopLeft,
        borderBottomRightRadius: EXPRESSIVE_RADII.leafBottomRight,
        borderTopRightRadius: EXPRESSIVE_RADII.leafCornerSmall,
        borderBottomLeftRadius: EXPRESSIVE_RADII.leafCornerSmall,
      };
    case 'pebble':
      return {
        borderRadius: EXPRESSIVE_RADII.cardLarge,
      };
    case 'standard':
    default:
      return {
        borderRadius: EXPRESSIVE_RADII.cardStandard,
      };
  }
}

export function M3Card({
  children,
  shape = 'standard',
  tonal = false,
  onPress,
  disabled = false,
  style,
  accessibilityLabel,
}: M3CardProps) {
  const { colors } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const pressed = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => {
    const scaleVal = pressed.value ? 0.985 : 1;
    return {
      transform: [
        {
          scale: reducedMotion
            ? withTiming(scaleVal, { duration: 100 })
            : withSpring(scaleVal, { damping: 16, stiffness: 280 }),
        },
      ],
    };
  });

  const baseStyle: ViewStyle = {
    backgroundColor: tonal ? colors.cardSecondary : colors.card,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    padding: 18,
    ...getShapeRadii(shape),
  };

  if (onPress) {
    return (
      <AnimatedPressable
        onPress={onPress}
        disabled={disabled}
        onPressIn={() => {
          pressed.value = 1;
        }}
        onPressOut={() => {
          pressed.value = 0;
        }}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ disabled }}
        style={[baseStyle, styles.shadow, disabled && { opacity: 0.6 }, animatedStyle, style]}
      >
        {children}
      </AnimatedPressable>
    );
  }

  return <View style={[baseStyle, styles.shadow, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  shadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 3,
  },
});
