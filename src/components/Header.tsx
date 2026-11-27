import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { usePathname, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { FONTS, useAppTheme } from '../theme/tokens';
import { BrandLogo } from './BrandLogo';
import { useAppStore } from '../store/useAppStore';
import { useT } from '../i18n';

export const HEADER_HEIGHT = 60;

export interface HeaderProps {
  title: string;
  subtitle?: string;
  showBrandLogo?: boolean;
  showAvatar?: boolean;
  showLanguageToggle?: boolean;
  onBackPress?: () => void;
  onAvatarPress?: () => void;
  rightSlot?: React.ReactNode;
}

export function Header({
  title,
  subtitle,
  showBrandLogo = false,
  showAvatar = false,
  showLanguageToggle = true,
  onBackPress,
  onAvatarPress,
  rightSlot,
}: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { colors, scale } = useAppTheme();
  const { t, lang } = useT();

  const setLanguage = useAppStore((s) => s.setLanguage);
  const user = useAppStore((s) => s.user);
  const profile = useAppStore((s) => s.profile);
  const localSelfieUri = useAppStore((s) => s.localSelfieUri);

  const [photoError, setPhotoError] = useState(false);

  const primaryAvatarUri = user?.photoUrl ?? localSelfieUri;
  const avatarUri =
    photoError && primaryAvatarUri === user?.photoUrl ? localSelfieUri : primaryAvatarUri;

  useEffect(() => {
    setPhotoError(false);
  }, [user?.photoUrl, localSelfieUri]);
  const displayName = profile?.displayName ?? user?.displayName ?? 'MP';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'MP';

  const handleAvatarPress = () => {
    if (onAvatarPress) {
      onAvatarPress();
      return;
    }
    if (pathname !== '/profile') {
      router.push('/(tabs)/profile');
    }
  };

  return (
    <View
      style={[
        styles.headerOuter,
        {
          shadowColor: colors.isDark ? '#000000' : '#0B2413',
          shadowOpacity: colors.isDark ? 0.36 : 0.1,
        },
      ]}
    >
      <View
        style={[
          styles.glassClip,
          {
            borderBottomColor: colors.borderSubtle,
          },
        ]}
      >
        <BlurView
          intensity={colors.isDark ? 56 : 72}
          tint={colors.isDark ? 'dark' : 'light'}
          blurMethod="dimezisBlurViewSdk31Plus"
          style={styles.blurFill}
        >
          {/* Material 3 Expressive translucent AgriTech tint layer */}
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: colors.isDark
                  ? 'rgba(6, 19, 13, 0.64)'
                  : 'rgba(246, 251, 243, 0.72)',
              },
            ]}
          />

          {/* Delicate top specular edge */}
          <View
            pointerEvents="none"
            style={[
              styles.topHighlight,
              {
                backgroundColor: colors.isDark
                  ? 'rgba(124, 250, 39, 0.14)'
                  : 'rgba(255, 255, 255, 0.75)',
              },
            ]}
          />

          <View style={styles.inner}>
            <View style={styles.leftZone}>
              {onBackPress ? (
                <Pressable
                  onPress={onBackPress}
                  accessibilityRole="button"
                  accessibilityLabel={t.common.back}
                  style={({ pressed }) => [
                    styles.iconBtn,
                    { opacity: pressed ? 0.7 : 1 },
                  ]}
                >
                  <MaterialCommunityIcons name="arrow-left" size={22} color={colors.text} />
                </Pressable>
              ) : showBrandLogo ? (
                <BrandLogo size={28} />
              ) : null}

              <View style={styles.titleStack}>
                <Text
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  style={[
                    styles.title,
                    {
                      color: colors.text,
                      fontSize: Math.round(18.5 * scale),
                    },
                  ]}
                >
                  {title}
                </Text>
                {subtitle ? (
                  <Text
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    style={[
                      styles.subtitle,
                      {
                        color: colors.textSecondary,
                        fontSize: Math.round(11.5 * scale),
                      },
                    ]}
                  >
                    {subtitle}
                  </Text>
                ) : null}
              </View>
            </View>

            <View style={styles.rightZone}>
              {rightSlot ? (
                rightSlot
              ) : (
                <>
                  {showLanguageToggle && (
                    <Pressable
                      onPress={() => setLanguage(lang === 'fr' ? 'sw' : 'fr')}
                      accessibilityRole="button"
                      accessibilityLabel={
                        lang === 'fr' ? 'Passer en Kiswahili' : 'Passer en Français'
                      }
                      style={({ pressed }) => [
                        styles.langBtn,
                        { opacity: pressed ? 0.68 : 1 },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name="translate"
                        size={16}
                        color={colors.textSecondary}
                      />
                      <Text style={[styles.langText, { color: colors.text }]}>
                        {lang.toUpperCase()}
                      </Text>
                    </Pressable>
                  )}

                  {showAvatar && (
                    <Pressable
                      onPress={handleAvatarPress}
                      accessibilityRole="button"
                      accessibilityLabel={`${t.tabs.profile} · ${displayName}`}
                      style={({ pressed }) => [
                        styles.avatarHitbox,
                        { opacity: pressed ? 0.75 : 1 },
                      ]}
                    >
                      <View
                        style={[
                          styles.avatarCircle,
                          {
                            backgroundColor: colors.primarySubtle,
                            borderColor: colors.primary,
                          },
                        ]}
                      >
                        {avatarUri && !(photoError && avatarUri === user?.photoUrl) ? (
                          <Image
                            source={{ uri: avatarUri }}
                            style={styles.avatarImage}
                            contentFit="cover"
                            onError={() => setPhotoError(true)}
                          />
                        ) : (
                          <Text
                            style={[
                              styles.avatarInitials,
                              {
                                color: colors.isDark ? colors.primaryBright : colors.primary,
                              },
                            ]}
                          >
                            {initials}
                          </Text>
                        )}
                      </View>
                    </Pressable>
                  )}
                </>
              )}
            </View>
          </View>
        </BlurView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerOuter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: HEADER_HEIGHT,
    zIndex: 30,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 16,
    elevation: 6,
  },
  glassClip: {
    flex: 1,
    overflow: 'hidden',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  blurFill: {
    flex: 1,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  topHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
  },
  inner: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  leftZone: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  iconBtn: {
    minWidth: 44,
    minHeight: 44,
    marginLeft: -10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleStack: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: FONTS.displayBold,
    letterSpacing: -0.25,
  },
  subtitle: {
    fontFamily: FONTS.bodyRegular,
    marginTop: 1,
  },
  rightZone: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  langBtn: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  langText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12.5,
    letterSpacing: 0.4,
  },
  avatarHitbox: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -4,
  },
  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarInitials: {
    fontFamily: FONTS.displaySemiBold,
    fontSize: 12.5,
    letterSpacing: 0.3,
  },
});
