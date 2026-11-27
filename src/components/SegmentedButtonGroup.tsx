import React from 'react';
import { View, Pressable, Text, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
  withTiming,
  useReducedMotion,
} from 'react-native-reanimated';
import { EXPRESSIVE_RADII, FONTS, useAppTheme } from '../theme/tokens';

export interface SegmentOption<T extends string | number> {
  value: T;
  label: string;
}

interface SegmentedButtonGroupProps<T extends string | number> {
  options: SegmentOption<T>[];
  value: T | undefined;
  onChange: (val: T) => void;
  wrap?: boolean;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function SegmentItem<T extends string | number>({
  option,
  selected,
  onSelect,
  wrap,
}: {
  option: SegmentOption<T>;
  selected: boolean;
  onSelect: () => void;
  wrap: boolean;
}) {
  const { colors, scale } = useAppTheme();
  const reducedMotion = useReducedMotion();

  const animatedStyle = useAnimatedStyle(() => {
    const targetRadius = selected
      ? EXPRESSIVE_RADII.segmentActive
      : EXPRESSIVE_RADII.segmentRest;
    return {
      borderRadius: reducedMotion
        ? targetRadius
        : withSpring(targetRadius, { damping: 16, stiffness: 260 }),
    };
  }, [selected, reducedMotion]);

  return (
    <AnimatedPressable
      onPress={onSelect}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[
        styles.segment,
        !wrap && styles.segmentFlex,
        {
          backgroundColor: selected ? colors.primary : colors.cardSecondary,
          borderColor: selected ? colors.primary : colors.borderSubtle,
        },
        animatedStyle,
      ]}
    >
      <Text
        numberOfLines={1}
        style={[
          styles.label,
          {
            color: selected ? colors.onPrimary : colors.textSecondary,
            fontSize: Math.round(13.5 * scale),
          },
        ]}
      >
        {option.label}
      </Text>
    </AnimatedPressable>
  );
}

export function SegmentedButtonGroup<T extends string | number>({
  options,
  value,
  onChange,
  wrap = false,
}: SegmentedButtonGroupProps<T>) {
  return (
    <View style={[styles.row, wrap && styles.rowWrap]}>
      {options.map((opt) => (
        <SegmentItem
          key={String(opt.value)}
          option={opt}
          selected={opt.value === value}
          onSelect={() => onChange(opt.value)}
          wrap={wrap}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  rowWrap: {
    flexWrap: 'wrap',
  },
  segment: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  segmentFlex: {
    flex: 1,
  },
  label: {
    fontFamily: FONTS.bodySemiBold,
  },
});
