import React from 'react';
import { View, Pressable, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { EXPRESSIVE_RADII, FONTS, useAppTheme } from '../theme/tokens';

interface SplitActionButtonProps {
  primaryLabel: string;
  onPrimaryPress: () => void;
  secondaryLabel: string;
  secondaryIcon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  onSecondaryPress: () => void;
}

export function SplitActionButton({
  primaryLabel,
  onPrimaryPress,
  secondaryLabel,
  secondaryIcon,
  onSecondaryPress,
}: SplitActionButtonProps) {
  const { colors, scale } = useAppTheme();

  return (
    <View style={styles.container}>
      <Pressable
        onPress={onPrimaryPress}
        accessibilityRole="button"
        accessibilityLabel={primaryLabel}
        style={({ pressed }) => [
          styles.primaryHalf,
          {
            backgroundColor: colors.cardSecondary,
            borderColor: colors.border,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <Text
          numberOfLines={1}
          style={[
            styles.label,
            { color: colors.text, fontSize: Math.round(14 * scale) },
          ]}
        >
          {primaryLabel}
        </Text>
      </Pressable>

      <Pressable
        onPress={onSecondaryPress}
        accessibilityRole="button"
        accessibilityLabel={secondaryLabel}
        style={({ pressed }) => [
          styles.secondaryHalf,
          {
            backgroundColor: colors.primarySubtle,
            borderColor: colors.border,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <MaterialCommunityIcons
          name={secondaryIcon}
          size={20}
          color={colors.isDark ? colors.primaryBright : colors.primary}
        />
        <Text
          numberOfLines={1}
          style={[
            styles.label,
            {
              color: colors.isDark ? colors.primaryBright : colors.primary,
              fontSize: Math.round(14 * scale),
            },
          ]}
        >
          {secondaryLabel}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 4,
  },
  primaryHalf: {
    flex: 1,
    minHeight: 48,
    borderTopLeftRadius: EXPRESSIVE_RADII.buttonPressed,
    borderBottomLeftRadius: EXPRESSIVE_RADII.buttonPressed,
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  secondaryHalf: {
    minHeight: 48,
    borderTopRightRadius: EXPRESSIVE_RADII.buttonPressed,
    borderBottomRightRadius: EXPRESSIVE_RADII.buttonPressed,
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    gap: 8,
  },
  label: {
    fontFamily: FONTS.bodySemiBold,
  },
});
