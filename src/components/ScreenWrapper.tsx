import React from 'react';
import {
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '../theme/tokens';
import { useAppStore } from '../store/useAppStore';
import { OfflineBanner, ToastBanner } from './StatusViews';
import { AmbientBackground } from './AmbientBackground';
import { Header, HEADER_HEIGHT } from './Header';
import { ScreenTransition } from './ScreenTransition';

interface ScreenWrapperProps {
  children: React.ReactNode;
  scrollable?: boolean;
  style?: ViewStyle;
  contentContainerStyle?: ViewStyle;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  headerTitle?: string;
  headerSubtitle?: string;
  showBrandLogo?: boolean;
  showHeaderAvatar?: boolean;
  onBackPress?: () => void;
  headerRight?: React.ReactNode;
}

export function ScreenWrapper({
  children,
  scrollable = true,
  style,
  contentContainerStyle,
  edges = ['top', 'left', 'right'],
  headerTitle,
  headerSubtitle,
  showBrandLogo = false,
  showHeaderAvatar = false,
  onBackPress,
  headerRight,
}: ScreenWrapperProps) {
  const { colors } = useAppTheme();
  const isConnected = useAppStore((s) => s.isNetworkConnected);
  const offlineModeSimulated = useAppStore((s) => s.offlineModeSimulated);
  const offlineQueueCount = useAppStore((s) => s.offlineQueue.length);
  const isSyncingQueue = useAppStore((s) => s.isSyncingQueue);

  const hasHeader = Boolean(headerTitle);
  const hasConnectionBanner =
    !isConnected || offlineModeSimulated || offlineQueueCount > 0 || isSyncingQueue;

  return (
    <SafeAreaView
      edges={edges}
      style={[styles.safe, { backgroundColor: colors.background }, style]}
    >
      <AmbientBackground />

      {hasConnectionBanner ? (
        <View
          style={[
            styles.stickyBannerSlot,
            hasHeader ? { marginTop: HEADER_HEIGHT } : undefined,
          ]}
        >
          <OfflineBanner />
        </View>
      ) : null}

      <ScreenTransition style={styles.flex}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.responsiveCenter}>
            {scrollable ? (
              <ScrollView
                style={styles.flex}
                contentContainerStyle={[
                  styles.scrollContent,
                  !hasConnectionBanner && hasHeader
                    ? { paddingTop: HEADER_HEIGHT + 16 }
                    : undefined,
                  contentContainerStyle,
                ]}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {children}
              </ScrollView>
            ) : (
              <View
                style={[
                  styles.flex,
                  !hasConnectionBanner && hasHeader
                    ? { paddingTop: HEADER_HEIGHT }
                    : undefined,
                  contentContainerStyle,
                ]}
              >
                {children}
              </View>
            )}
          </View>
        </KeyboardAvoidingView>
      </ScreenTransition>

      <View
        pointerEvents="box-none"
        style={[
          styles.toastOverlay,
          {
            top: (hasHeader ? HEADER_HEIGHT : 0) + (hasConnectionBanner ? 44 : 0),
          },
        ]}
      >
        <ToastBanner />
      </View>

      {headerTitle ? (
        <Header
          title={headerTitle}
          subtitle={headerSubtitle}
          showBrandLogo={showBrandLogo}
          showAvatar={showHeaderAvatar}
          onBackPress={onBackPress}
          rightSlot={headerRight}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  stickyBannerSlot: {
    zIndex: 24,
  },
  responsiveCenter: {
    flex: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 34,
    gap: 16,
  },
  toastOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 28,
  },
});
