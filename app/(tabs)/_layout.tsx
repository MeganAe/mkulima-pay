import React, { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { CustomTabBar } from '../../src/components/CustomTabBar';
import { BiometricGate } from '../../src/components/BiometricGate';
import { useAppStore } from '../../src/store/useAppStore';

export default function TabsLayout() {
  const hydrated = useAppStore((s) => s.hydrated);
  const user = useAppStore((s) => s.user);
  const identityStatus = useAppStore((s) => s.profile?.identityStatus);
  const biometricUnlocked = useAppStore((s) => s.biometricUnlocked);
  const setBiometricUnlocked = useAppStore((s) => s.setBiometricUnlocked);

  const isVerifiedUser = Boolean(user && identityStatus === 'verified');
  const appStateRef = useRef<string>(AppState.currentState ?? 'active');

  useEffect(() => {
    if (Platform.OS === 'web' || !isVerifiedUser) {
      return;
    }

    const subscription = AppState.addEventListener('change', (nextState) => {
      if (appStateRef.current === 'background' && nextState === 'active') {
        setBiometricUnlocked(false);
      }
      appStateRef.current = nextState;
    });

    return () => {
      subscription.remove();
    };
  }, [isVerifiedUser, setBiometricUnlocked]);

  if (!hydrated) {
    return null;
  }

  // Biometric lock applies exclusively to verified users before entering the dashboard
  if (isVerifiedUser && !biometricUnlocked) {
    return <BiometricGate />;
  }

  return (
    <Tabs
      tabBar={(props) => (
        <CustomTabBar
          state={props.state}
          emitter={props.emitter}
          navigateToTab={props.navigateToTab}
        />
      )}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="credit" />
      <Tabs.Screen name="history" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
