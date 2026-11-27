import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  useReducedMotion,
} from 'react-native-reanimated';
import { FONTS, useAppTheme } from '../src/theme/tokens';
import { useAppStore } from '../src/store/useAppStore';
import { useT, formatTpl } from '../src/i18n';
import { provideHalisiService } from '../src/services/halisi';
import { ScreenWrapper } from '../src/components/ScreenWrapper';
import { M3Button } from '../src/components/M3Button';
import { M3Card } from '../src/components/M3Card';
import { FaceVerificationResult } from '../src/types';

export default function VerifyFaceScreen() {
  const router = useRouter();
  const { colors, scale } = useAppTheme();
  const { t, lang } = useT();
  const reducedMotion = useReducedMotion();

  const localSelfieUri = useAppStore((s) => s.localSelfieUri);
  const demoMode = useAppStore((s) => s.demoMode);
  const markFaceVerified = useAppStore((s) => s.markFaceVerified);
  const showToast = useAppStore((s) => s.showToast);

  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [result, setResult] = useState<FaceVerificationResult | null>(null);

  const ringScale = useSharedValue(1);

  useEffect(() => {
    if (reducedMotion) return;
    ringScale.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 900 }),
        withTiming(1, { duration: 900 })
      ),
      -1,
      true
    );
  }, [ringScale, reducedMotion]);

  const ringAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.value }],
  }));

  const runVerification = async (uri: string) => {
    setAnalyzing(true);
    setResult(null);
    try {
      const halisi = provideHalisiService();
      const res = await halisi.verifyFace(uri, localSelfieUri, demoMode, lang);
      setResult(res);
      if (res.success) {
        await markFaceVerified(res.score);
      } else {
        setAttempts((prev) => prev + 1);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t.common.errorGeneric;
      console.error('Face verification error:', err);
      showToast({
        message: msg,
        type: 'error',
        onRetry: () => void runVerification(uri),
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCameraCapture = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 });
        if (photo?.uri) {
          await runVerification(photo.uri);
          return;
        }
      } catch (err: unknown) {
        console.warn('Camera capture fallback:', err);
      }
    }
    if (localSelfieUri) {
      await runVerification(localSelfieUri);
    }
  };

  const handleFallbackImport = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      await runVerification(res.assets[0].uri);
    }
  };

  if (!localSelfieUri) {
    return (
      <ScreenWrapper headerTitle={t.verify.title} onBackPress={() => router.back()}>
        <M3Card shape="leaf">
          <View style={styles.emptyWrap}>
            <MaterialCommunityIcons name="account-alert-outline" size={40} color={colors.gold} />
            <Text style={[styles.resTitle, { color: colors.text }]}>
              {t.verify.needEnrollmentTitle}
            </Text>
            <Text style={[styles.resBody, { color: colors.textSecondary }]}>
              {t.verify.needEnrollmentBody}
            </Text>
            <M3Button
              label={t.verify.goToEnrollment}
              onPress={() => router.replace('/enrollment')}
              style={styles.fullBtn}
            />
          </View>
        </M3Card>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper headerTitle={t.verify.title} onBackPress={() => router.back()}>
      <Text style={[styles.instruction, { color: colors.text, fontSize: Math.round(17 * scale) }]}>
        {t.verify.instruction}
      </Text>

      <View style={styles.cameraCenter}>
        <Animated.View
          style={[
            styles.animatedRing,
            {
              borderColor: analyzing ? colors.gold : result?.success ? colors.primaryBright : colors.primary,
            },
            ringAnimStyle,
          ]}
        >
          {permission?.granted ? (
            <CameraView ref={cameraRef} style={styles.camera} facing="front" />
          ) : (
            <View style={[styles.cameraFallback, { backgroundColor: colors.cardSecondary }]}>
              <MaterialCommunityIcons name="face-recognition" size={56} color={colors.primary} />
              <Pressable onPress={() => void requestPermission()}>
                <Text style={[styles.permLink, { color: colors.gold }]}>{t.common.retry}</Text>
              </Pressable>
            </View>
          )}
        </Animated.View>
      </View>

      <Text style={[styles.disclaimer, { color: colors.textSecondary }]}>
        {t.verify.demoDisclaimer}
      </Text>

      {result && (
        <M3Card shape={result.success ? 'leaf' : 'standard'}>
          <View style={styles.resultBox}>
            <MaterialCommunityIcons
              name={result.success ? 'check-circle-outline' : 'alert-circle-outline'}
              size={32}
              color={result.success ? colors.primary : colors.error}
            />
            <Text
              style={[
                styles.resTitle,
                { color: result.success ? colors.primary : colors.error },
              ]}
            >
              {result.success ? t.verify.successTitle : t.verify.failTitle}
            </Text>

            {result.success ? (
              <>
                <Text style={[styles.scoreHero, { color: colors.text }]}>
                  {result.score}%
                </Text>
                <Text style={[styles.resBody, { color: colors.textSecondary }]}>
                  {t.verify.scoreLabel} · {t.verify.livenessConfirmed}
                </Text>
                <M3Button
                  label={t.verify.continueToCredit}
                  onPress={() => router.replace('/(tabs)/credit')}
                  style={styles.fullBtn}
                />
              </>
            ) : (
              <>
                <Text style={[styles.resBody, { color: colors.text }]}>{result.message}</Text>
                <Text style={[styles.attemptsText, { color: colors.gold }]}>
                  {formatTpl(t.verify.attemptsRemaining, { count: Math.min(3, attempts) })}
                </Text>
                {result.tips?.map((tip) => (
                  <Text key={tip} style={[styles.tipText, { color: colors.textSecondary }]}>
                    · {tip}
                  </Text>
                ))}
                {attempts >= 3 && (
                  <View style={[styles.helpBox, { borderTopColor: colors.borderSubtle }]}>
                    <Text style={[styles.helpTitle, { color: colors.error }]}>
                      {t.verify.maxAttemptsTitle}
                    </Text>
                    <Text style={[styles.resBody, { color: colors.textSecondary }]}>
                      {t.verify.maxAttemptsBody}
                    </Text>
                  </View>
                )}
              </>
            )}
          </View>
        </M3Card>
      )}

      {!result?.success && (
        <View style={styles.actions}>
          <M3Button
            label={analyzing ? t.verify.analyzing : result ? t.verify.retryVerify : t.verify.captureAndVerify}
            loading={analyzing}
            disabled={attempts >= 3}
            onPress={() => void handleCameraCapture()}
          />
          <M3Button
            label={t.verify.fallbackVerify}
            variant="tonal"
            disabled={analyzing || attempts >= 3}
            onPress={() => void handleFallbackImport()}
          />
        </View>
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: FONTS.displayBold,
  },
  instruction: {
    fontFamily: FONTS.displaySemiBold,
    textAlign: 'center',
    marginTop: 6,
  },
  cameraCenter: {
    alignItems: 'center',
    marginVertical: 14,
  },
  animatedRing: {
    width: 240,
    height: 240,
    borderRadius: 120,
    borderWidth: 4,
    overflow: 'hidden',
  },
  camera: {
    width: '100%',
    height: '100%',
  },
  cameraFallback: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  permLink: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
  },
  disclaimer: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 12,
    textAlign: 'center',
  },
  emptyWrap: {
    alignItems: 'center',
    gap: 12,
  },
  resultBox: {
    gap: 8,
    alignItems: 'flex-start',
  },
  resTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 19,
  },
  scoreHero: {
    fontFamily: FONTS.displayExtraBold,
    fontSize: 38,
    fontVariant: ['tabular-nums'],
  },
  resBody: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 14,
    lineHeight: 20,
  },
  attemptsText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
  },
  tipText: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 13,
  },
  helpBox: {
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 4,
    width: '100%',
  },
  helpTitle: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 14,
  },
  actions: {
    gap: 10,
  },
  fullBtn: {
    width: '100%',
    marginTop: 8,
  },
});
