import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Platform, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import * as LocalAuthentication from 'expo-local-authentication';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { FONTS, useAppTheme } from '../theme/tokens';
import { useT } from '../i18n';
import { useAppStore } from '../store/useAppStore';
import { ScreenWrapper } from './ScreenWrapper';
import { BrandLogo } from './BrandLogo';
import { FluidLightCard } from './FluidLightCard';
import { M3Button } from './M3Button';
import { SegmentedButtonGroup } from './SegmentedButtonGroup';

type BiometricIconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

export function BiometricGate() {
  const router = useRouter();
  const { colors, scale } = useAppTheme();
  const { t, lang } = useT();

  const user = useAppStore((s) => s.user);
  const profile = useAppStore((s) => s.profile);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const setBiometricUnlocked = useAppStore((s) => s.setBiometricUnlocked);
  const signOutUser = useAppStore((s) => s.signOutUser);

  const [checkingCapability, setCheckingCapability] = useState(true);
  const [canUseSystemAuth, setCanUseSystemAuth] = useState(false);
  const [authenticating, setAuthenticating] = useState(false);
  const [iconName, setIconName] = useState<BiometricIconName>('shield-lock-outline');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusTone, setStatusTone] = useState<'info' | 'error'>('info');

  const autoTriggeredRef = useRef(false);

  const runSystemBiometricAuth = useCallback(async () => {
    if (Platform.OS === 'web') {
      setBiometricUnlocked(true);
      return;
    }

    setAuthenticating(true);
    setStatusMessage(null);
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: t.biometricGate.promptMessage,
        cancelLabel: t.biometricGate.cancelLabel,
        fallbackLabel: t.biometricGate.fallbackLabel,
        disableDeviceFallback: false,
      });

      if (result.success) {
        setBiometricUnlocked(true);
        return;
      }

      setStatusTone('error');
      if (result.error === 'user_cancel' || result.error === 'system_cancel' || result.error === 'app_cancel') {
        setStatusMessage(t.biometricGate.authCancelled);
      } else if (result.error === 'lockout') {
        setStatusMessage(t.biometricGate.authLockout);
      } else {
        setStatusMessage(t.biometricGate.authFailed);
      }
    } catch (err: unknown) {
      console.warn('LocalAuthentication prompt error:', err);
      setStatusTone('error');
      setStatusMessage(t.biometricGate.authFailed);
    } finally {
      setAuthenticating(false);
    }
  }, [
    setBiometricUnlocked,
    t.biometricGate.authCancelled,
    t.biometricGate.authFailed,
    t.biometricGate.authLockout,
    t.biometricGate.cancelLabel,
    t.biometricGate.fallbackLabel,
    t.biometricGate.promptMessage,
  ]);

  useEffect(() => {
    let active = true;

    const inspectCapabilities = async () => {
      try {
        const [hasHardware, isEnrolled, securityLevel, authTypes] = await Promise.all([
          LocalAuthentication.hasHardwareAsync(),
          LocalAuthentication.isEnrolledAsync(),
          LocalAuthentication.getEnrolledLevelAsync(),
          LocalAuthentication.supportedAuthenticationTypesAsync(),
        ]);

        if (!active) return;

        const systemSupported =
          Platform.OS !== 'web' &&
          ((hasHardware && isEnrolled) ||
            securityLevel !== LocalAuthentication.SecurityLevel.NONE);

        setCanUseSystemAuth(systemSupported);

        if (authTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
          setIconName('face-recognition');
        } else if (authTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
          setIconName('fingerprint');
        } else {
          setIconName('shield-lock-outline');
        }

        if (Platform.OS === 'web') {
          setStatusTone('info');
          setStatusMessage(t.biometricGate.webNotice);
        } else if (!systemSupported) {
          setStatusTone('info');
          setStatusMessage(t.biometricGate.notEnrolledNotice);
        } else if (!autoTriggeredRef.current) {
          autoTriggeredRef.current = true;
          void runSystemBiometricAuth();
        }
      } catch (err: unknown) {
        console.warn('Biometric capability check failed:', err);
        if (active) {
          setCanUseSystemAuth(false);
          setStatusTone('info');
          setStatusMessage(
            Platform.OS === 'web'
              ? t.biometricGate.webNotice
              : t.biometricGate.notEnrolledNotice
          );
        }
      } finally {
        if (active) {
          setCheckingCapability(false);
        }
      }
    };

    void inspectCapabilities();
    return () => {
      active = false;
    };
  }, [runSystemBiometricAuth, t.biometricGate.notEnrolledNotice, t.biometricGate.webNotice]);

  const handlePrimaryUnlock = () => {
    if (canUseSystemAuth) {
      void runSystemBiometricAuth();
    } else {
      setBiometricUnlocked(true);
    }
  };

  const handleSwitchAccount = async () => {
    await signOutUser();
    router.replace('/(auth)/login');
  };

  const farmerName =
    profile?.displayName ?? user?.displayName ?? t.home.defaultFarmer;

  return (
    <ScreenWrapper scrollable={false}>
      <View style={styles.container}>
        <View style={styles.topBar}>
          <BrandLogo size={36} />
          <View style={styles.langWidth}>
            <SegmentedButtonGroup<'fr' | 'sw'>
              value={lang}
              onChange={setLanguage}
              options={[
                { value: 'fr', label: 'FR' },
                { value: 'sw', label: 'SW' },
              ]}
            />
          </View>
        </View>

        <FluidLightCard delay={30}>
          <View style={styles.cardBody}>
            <MaterialCommunityIcons
              name={iconName}
              size={44}
              color={colors.isDark ? colors.primaryBright : colors.primary}
            />

            <Text
              style={[
                styles.title,
                { color: colors.text, fontSize: Math.round(26 * scale) },
              ]}
            >
              {t.biometricGate.title}
            </Text>

            <Text
              style={[
                styles.subtitle,
                { color: colors.textSecondary, fontSize: Math.round(14.5 * scale) },
              ]}
            >
              {t.biometricGate.subtitle}
            </Text>

            <View style={[styles.accountDivider, { backgroundColor: colors.borderSubtle }]} />

            <View style={styles.identityMeta}>
              <Text
                numberOfLines={1}
                style={[
                  styles.farmerName,
                  { color: colors.text, fontSize: Math.round(16 * scale) },
                ]}
              >
                {farmerName}
              </Text>
              <View style={styles.verifiedRow}>
                <MaterialCommunityIcons
                  name="check-decagram-outline"
                  size={16}
                  color={colors.primary}
                />
                <Text
                  style={[
                    styles.verifiedText,
                    { color: colors.primary, fontSize: Math.round(13 * scale) },
                  ]}
                >
                  {t.biometricGate.verifiedBadge}
                </Text>
              </View>
            </View>

            {checkingCapability ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : statusMessage ? (
              <Text
                style={[
                  styles.statusMessage,
                  {
                    color: statusTone === 'error' ? colors.error : colors.textSecondary,
                    fontSize: Math.round(13 * scale),
                  },
                ]}
              >
                {statusMessage}
              </Text>
            ) : null}
          </View>
        </FluidLightCard>

        <View style={styles.actions}>
          <M3Button
            label={
              canUseSystemAuth
                ? t.biometricGate.unlockButton
                : t.biometricGate.unlockWebFallback
            }
            loading={authenticating || checkingCapability}
            onPress={handlePrimaryUnlock}
          />
          <M3Button
            label={t.biometricGate.switchAccount}
            variant="outline"
            disabled={authenticating}
            onPress={() => void handleSwitchAccount()}
          />
        </View>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingVertical: 18,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  langWidth: {
    width: 130,
  },
  cardBody: {
    gap: 10,
    alignItems: 'flex-start',
  },
  title: {
    fontFamily: FONTS.displayExtraBold,
    letterSpacing: -0.4,
    marginTop: 6,
  },
  subtitle: {
    fontFamily: FONTS.bodyRegular,
    lineHeight: 22,
  },
  accountDivider: {
    width: '100%',
    height: 1,
    marginVertical: 6,
  },
  identityMeta: {
    gap: 4,
  },
  farmerName: {
    fontFamily: FONTS.displaySemiBold,
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  verifiedText: {
    fontFamily: FONTS.bodySemiBold,
  },
  statusMessage: {
    fontFamily: FONTS.bodyRegular,
    lineHeight: 19,
    marginTop: 4,
  },
  actions: {
    gap: 12,
    paddingBottom: 14,
  },
});
