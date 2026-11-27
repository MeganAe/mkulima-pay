import React from 'react';
import { View, Text, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { FONTS, useAppTheme } from '../theme/tokens';
import { useAppStore } from '../store/useAppStore';
import { useT, formatTpl } from '../i18n';

export function OfflineBanner() {
  const { colors, scale } = useAppTheme();
  const { t } = useT();
  const isConnected = useAppStore((s) => s.isNetworkConnected);
  const simulated = useAppStore((s) => s.offlineModeSimulated);
  const offlineQueue = useAppStore((s) => s.offlineQueue);
  const isSyncingQueue = useAppStore((s) => s.isSyncingQueue);
  const syncOfflineQueue = useAppStore((s) => s.syncOfflineQueue);

  const isOffline = !isConnected || simulated;
  if (!isOffline && offlineQueue.length === 0 && !isSyncingQueue) {
    return null;
  }

  const queueCount = offlineQueue.length;
  const accent = isOffline ? colors.gold : colors.primary;
  const bg = isOffline ? colors.goldSubtle : colors.primarySubtle;

  const message = isOffline
    ? queueCount > 0
      ? `${t.common.offlineBanner} · ${formatTpl(t.common.offlineQueued, { count: queueCount })}`
      : t.common.offlineBanner
    : isSyncingQueue
    ? formatTpl(t.common.syncingQueue, { count: queueCount })
    : formatTpl(t.common.pendingQueueOnline, { count: queueCount });

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.offlineBar,
        {
          backgroundColor: bg,
          borderBottomColor: accent,
        },
      ]}
    >
      <View style={styles.offlineInner}>
        {isSyncingQueue && !isOffline ? (
          <ActivityIndicator size="small" color={accent} />
        ) : (
          <MaterialCommunityIcons
            name={isOffline ? 'cloud-off-outline' : 'cloud-sync-outline'}
            size={17}
            color={accent}
          />
        )}
        <Text
          numberOfLines={2}
          style={[
            styles.offlineText,
            { color: isOffline ? colors.gold : colors.text, fontSize: Math.round(12.5 * scale) },
          ]}
        >
          {message}
        </Text>
        {!isOffline && !isSyncingQueue && queueCount > 0 && (
          <Pressable
            onPress={() => void syncOfflineQueue()}
            accessibilityRole="button"
            accessibilityLabel={t.common.syncNow}
            style={({ pressed }) => [
              styles.syncBtn,
              { opacity: pressed ? 0.72 : 1 },
            ]}
          >
            <Text style={[styles.syncBtnText, { color: colors.isDark ? colors.primaryBright : colors.primary }]}>
              {t.common.syncNow}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

export function ToastBanner() {
  const { colors, scale } = useAppTheme();
  const { t } = useT();
  const toast = useAppStore((s) => s.toast);
  const clearToast = useAppStore((s) => s.clearToast);

  if (!toast) return null;

  const isError = toast.type === 'error';
  const accent = isError ? colors.error : toast.type === 'success' ? colors.primary : colors.gold;
  const bg = isError ? colors.errorSubtle : toast.type === 'success' ? colors.primarySubtle : colors.cardSecondary;

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.toastWrap,
        { backgroundColor: bg, borderColor: accent },
      ]}
    >
      <MaterialCommunityIcons
        name={isError ? 'alert-circle-outline' : 'information-outline'}
        size={20}
        color={accent}
      />
      <Text
        style={[
          styles.toastText,
          { color: colors.text, fontSize: Math.round(13.5 * scale) },
        ]}
      >
        {toast.message}
      </Text>
      {toast.onRetry && (
        <Pressable
          onPress={() => {
            const retry = toast.onRetry;
            clearToast();
            retry?.();
          }}
          style={styles.toastAction}
        >
          <Text style={[styles.toastActionText, { color: accent }]}>{t.common.retry}</Text>
        </Pressable>
      )}
      <Pressable onPress={clearToast} style={styles.toastClose} accessibilityLabel={t.common.close}>
        <MaterialCommunityIcons name="close" size={18} color={colors.textSecondary} />
      </Pressable>
    </View>
  );
}

export function SkeletonBox({ height = 72 }: { height?: number }) {
  const { colors } = useAppTheme();
  return (
    <View
      style={[
        styles.skeleton,
        { height, backgroundColor: colors.cardSecondary, borderColor: colors.borderSubtle },
      ]}
    />
  );
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.errorBoundary}>
          <Text style={styles.errorTitle}>Mkulima Pay</Text>
          <Text style={styles.errorMsg}>{this.state.message || 'Erreur inattendue'}</Text>
          <Pressable
            onPress={() => this.setState({ hasError: false, message: '' })}
            style={styles.errorBtn}
          >
            <Text style={styles.errorBtnText}>Réessayer</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  offlineBar: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  offlineInner: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  offlineText: {
    fontFamily: FONTS.bodyMedium,
    flex: 1,
  },
  syncBtn: {
    minHeight: 36,
    paddingHorizontal: 8,
    justifyContent: 'center',
  },
  syncBtnText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12.5,
  },
  toastWrap: {
    marginHorizontal: 16,
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  toastText: {
    flex: 1,
    fontFamily: FONTS.bodyMedium,
  },
  toastAction: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  toastActionText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
  },
  toastClose: {
    minWidth: 36,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skeleton: {
    borderRadius: 20,
    borderWidth: 1,
    opacity: 0.6,
  },
  errorBoundary: {
    flex: 1,
    backgroundColor: '#06130D',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  errorTitle: {
    fontSize: 22,
    color: '#16C94A',
    fontWeight: '700',
  },
  errorMsg: {
    fontSize: 14,
    color: '#A8B6AE',
    textAlign: 'center',
  },
  errorBtn: {
    backgroundColor: '#16C94A',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 16,
    marginTop: 8,
  },
  errorBtnText: {
    color: '#06130D',
    fontWeight: '600',
  },
});
