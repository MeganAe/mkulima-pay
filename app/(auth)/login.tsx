import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Platform, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { GoogleAuthProvider, signInWithCredential, signInWithPopup } from 'firebase/auth';
import { FONTS, useAppTheme } from '../../src/theme/tokens';
import { useT } from '../../src/i18n';
import { useAppStore } from '../../src/store/useAppStore';
import { getFirebaseServices } from '../../src/services/firebase';
import { ScreenWrapper } from '../../src/components/ScreenWrapper';
import { BrandLogo } from '../../src/components/BrandLogo';
import { GoogleGLogo } from '../../src/components/GoogleGLogo';
import { M3Button } from '../../src/components/M3Button';
import { SegmentedButtonGroup } from '../../src/components/SegmentedButtonGroup';
import firebaseConfig from '../../firebase-applet-config.json';

WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const router = useRouter();
  const { colors, scale } = useAppTheme();
  const { t, lang } = useT();
  const setLanguage = useAppStore((s) => s.setLanguage);
  const signInUser = useAppStore((s) => s.signInUser);
  const showToast = useAppStore((s) => s.showToast);

  const [loading, setLoading] = useState(false);

  const webClientId =
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ||
    firebaseConfig.oAuthClientId ||
    '281351823350-cdu9lvsv4ft6ghptdfbqerhq9vjt91ea.apps.googleusercontent.com';
  const androidClientId =
    process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ||
    '281351823350-5fbrdquc9v7cl9adaoc7ehd4jf4bjbj9.apps.googleusercontent.com';
  const iosClientId =
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ||
    '281351823350-sbj7dld2ajssgcrhsls8k56otk26ncf5.apps.googleusercontent.com';

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId,
    androidClientId,
    iosClientId,
  });

  useEffect(() => {
    if (response?.type === 'success') {
      const idToken = response.authentication?.idToken ?? response.params?.id_token;
      if (idToken) {
        void handleExchangeCredential(idToken);
      }
    }
  }, [response]);

  const handleExchangeCredential = async (idToken: string) => {
    setLoading(true);
    try {
      const { auth } = getFirebaseServices();
      const credential = GoogleAuthProvider.credential(idToken);
      const userCred = await signInWithCredential(auth, credential);
      const token = await userCred.user.getIdToken();
      await signInUser(
        {
          uid: userCred.user.uid,
          displayName: userCred.user.displayName ?? t.home.defaultFarmer,
          email: userCred.user.email ?? 'producteur@mkulimapay.cd',
          photoUrl: userCred.user.photoURL ?? undefined,
          isDemo: false,
        },
        token
      );
      router.replace('/(tabs)');
    } catch (err: unknown) {
      console.error('Google credential sign-in failed:', err);
      showToast({ message: t.auth.authError, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleGooglePress = async () => {
    setLoading(true);
    try {
      if (Platform.OS === 'web') {
        const { auth } = getFirebaseServices();
        const provider = new GoogleAuthProvider();
        const userCred = await signInWithPopup(auth, provider);
        const token = await userCred.user.getIdToken();
        await signInUser(
          {
            uid: userCred.user.uid,
            displayName: userCred.user.displayName ?? t.home.defaultFarmer,
            email: userCred.user.email ?? 'producteur@mkulimapay.cd',
            photoUrl: userCred.user.photoURL ?? undefined,
            isDemo: false,
          },
          token
        );
        router.replace('/(tabs)');
        return;
      }

      if (
        (Platform.OS === 'android' && !androidClientId) ||
        (Platform.OS === 'ios' && !iosClientId)
      ) {
        showToast({ message: t.auth.demoNotice, type: 'info' });
        setLoading(false);
        return;
      }

      if (request) {
        await promptAsync();
      }
    } catch (err: unknown) {
      console.error('Google Sign-In error:', err);
      showToast({ message: t.auth.authError, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setLoading(true);
    try {
      await signInUser(
        {
          uid: 'demo_mkulima_rdc',
          displayName: 'Jean-Paul Kasongo',
          email: 'kasongo.demo@mkulimapay.cd',
          isDemo: true,
        },
        'demo_session_token'
      );
      router.replace('/(tabs)');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenWrapper scrollable={false}>
      <View style={styles.container}>
        <View style={styles.topLang}>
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

        <View style={styles.heroBlock}>
          <BrandLogo size={68} />
          <Text
            style={[
              styles.title,
              { color: colors.text, fontSize: Math.round(32 * scale) },
            ]}
          >
            {t.auth.title}
          </Text>
          <Text
            style={[
              styles.subtitle,
              { color: colors.textSecondary, fontSize: Math.round(15.5 * scale) },
            ]}
          >
            {t.auth.subtitle}
          </Text>
        </View>

        <View style={styles.actions}>
          {/* Official Google Sign-In button specification */}
          <Pressable
            onPress={() => void handleGooglePress()}
            disabled={loading}
            accessibilityRole="button"
            accessibilityLabel={t.auth.googleButton}
            style={({ pressed }) => [
              styles.googleBtn,
              { opacity: pressed || loading ? 0.85 : 1 },
            ]}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#3C4043" />
            ) : (
              <>
                <GoogleGLogo size={20} />
                <Text style={styles.googleBtnText}>{t.auth.googleButton}</Text>
              </>
            )}
          </Pressable>

          <M3Button
            label={t.auth.demoButton}
            variant="tonal"
            disabled={loading}
            onPress={() => void handleDemoLogin()}
          />

          <Text
            style={[
              styles.notice,
              { color: colors.textSecondary, fontSize: Math.round(12.5 * scale) },
            ]}
          >
            {t.auth.demoNotice}
          </Text>
        </View>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 22,
    paddingVertical: 16,
    justifyContent: 'space-between',
  },
  topLang: {
    alignItems: 'flex-end',
  },
  langWidth: {
    width: 130,
  },
  heroBlock: {
    gap: 14,
  },
  title: {
    fontFamily: FONTS.displayExtraBold,
    lineHeight: 40,
  },
  subtitle: {
    fontFamily: FONTS.bodyRegular,
    lineHeight: 23,
  },
  actions: {
    gap: 14,
    paddingBottom: 18,
  },
  googleBtn: {
    height: 48,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DADCE0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 16,
  },
  googleBtnText: {
    color: '#3C4043',
    fontFamily: FONTS.bodySemiBold,
    fontSize: 15,
  },
  notice: {
    fontFamily: FONTS.bodyRegular,
    textAlign: 'center',
    marginTop: 4,
  },
});
