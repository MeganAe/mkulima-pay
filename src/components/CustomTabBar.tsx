import React from 'react';
import { View, Pressable, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FONTS, useAppTheme } from '../theme/tokens';
import { useT } from '../i18n';

export interface CustomTabBarProps {
  state: {
    index: number;
    routes: Array<{ key: string; name: string }>;
  };
  emitter: {
    emit: (event: {
      type: 'tabPress';
      target: string;
      canPreventDefault: true;
    }) => { defaultPrevented: boolean };
  };
  navigateToTab: (routeKey: string) => void;
}

type TabIconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

const TAB_ICONS: Record<string, TabIconName> = {
  index: 'home-variant',
  credit: 'sprout',
  history: 'clock-time-four-outline',
  profile: 'account-outline',
};

export function CustomTabBar({ state, emitter, navigateToTab }: CustomTabBarProps) {
  const { colors, scale } = useAppTheme();
  const { t } = useT();
  const insets = useSafeAreaInsets();

  const getLabel = (name: string): string => {
    switch (name) {
      case 'index':
        return t.tabs.home;
      case 'credit':
        return t.tabs.credit;
      case 'history':
        return t.tabs.history;
      case 'profile':
        return t.tabs.profile;
      default:
        return name;
    }
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.isDark
            ? 'rgba(11, 27, 18, 0.96)'
            : 'rgba(255, 255, 255, 0.96)',
          borderTopColor: colors.borderSubtle,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const iconName = TAB_ICONS[route.name] ?? 'circle-outline';
        const label = getLabel(route.name);
        const activeColor = colors.isDark ? colors.primaryBright : colors.primary;

        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: isFocused }}
            style={styles.tabButton}
          >
            <View style={styles.iconSlot}>
              <MaterialCommunityIcons
                name={iconName}
                size={23}
                color={isFocused ? activeColor : colors.textSecondary}
              />
            </View>
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                {
                  color: isFocused ? activeColor : colors.textSecondary,
                  fontFamily: isFocused ? FONTS.bodySemiBold : FONTS.bodyMedium,
                  fontSize: Math.round(11 * scale),
                },
              ]}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  tabButton: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  iconSlot: {
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    letterSpacing: 0.1,
  },
});
