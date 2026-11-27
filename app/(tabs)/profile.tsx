import React, { useEffect, useState } from 'react';
import { View, Text, Switch, Modal, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { FONTS, useAppTheme } from '../../src/theme/tokens';
import { useAppStore } from '../../src/store/useAppStore';
import { useT } from '../../src/i18n';
import { ScreenWrapper } from '../../src/components/ScreenWrapper';
import { M3Card } from '../../src/components/M3Card';
import { M3Button } from '../../src/components/M3Button';
import { SegmentedButtonGroup } from '../../src/components/SegmentedButtonGroup';
import { SpringModalCard } from '../../src/components/ScreenTransition';
import { HalisiDemoMode, ThemeMode } from '../../src/types';

export default function ProfileScreen() {
  const router = useRouter();
  const { colors, scale } = useAppTheme();
  const { t, lang } = useT();

  const user = useAppStore((s) => s.user);
  const profile = useAppStore((s) => s.profile);
  const localSelfieUri = useAppStore((s) => s.localSelfieUri);
  const themeMode = useAppStore((s) => s.themeMode);
  const largeText = useAppStore((s) => s.largeText);
  const notificationsEnabled = useAppStore((s) => s.notificationsEnabled);
  const offlineModeSimulated = useAppStore((s) => s.offlineModeSimulated);
  const demoMode = useAppStore((s) => s.demoMode);

  const setLanguage = useAppStore((s) => s.setLanguage);
  const setThemeMode = useAppStore((s) => s.setThemeMode);
  const setLargeText = useAppStore((s) => s.setLargeText);
  const setNotificationsEnabled = useAppStore((s) => s.setNotificationsEnabled);
  const setOfflineModeSimulated = useAppStore((s) => s.setOfflineModeSimulated);
  const setDemoMode = useAppStore((s) => s.setDemoMode);
  const signOutUser = useAppStore((s) => s.signOutUser);
  const wipeAllData = useAppStore((s) => s.wipeAllData);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [photoError, setPhotoError] = useState(false);

  const primaryAvatarUri = user?.photoUrl ?? localSelfieUri;
  const displayAvatarUri =
    photoError && primaryAvatarUri === user?.photoUrl ? localSelfieUri : primaryAvatarUri;

  useEffect(() => {
    setPhotoError(false);
  }, [user?.photoUrl, localSelfieUri]);

  const identityStatus = profile?.identityStatus ?? 'unverified';
  const statusColor =
    identityStatus === 'verified'
      ? colors.primary
      : identityStatus === 'pending'
      ? colors.gold
      : colors.error;

  const statusText =
    identityStatus === 'verified'
      ? t.home.statusVerified
      : identityStatus === 'pending'
      ? t.home.statusPending
      : t.home.statusUnverified;

  const initials = (profile?.displayName ?? user?.displayName ?? 'MP')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    await signOutUser();
    router.replace('/(auth)/login');
  };

  const handleWipeAll = async () => {
    setConfirmDeleteOpen(false);
    await wipeAllData();
    router.replace('/(auth)/onboarding');
  };

  return (
    <ScreenWrapper headerTitle={t.profile.title} showHeaderAvatar>
      {/* Farmer Identity Header Card */}
      <M3Card shape="leaf">
        <View style={styles.identityRow}>
          <View
            style={[
              styles.avatarCircle,
              { backgroundColor: colors.primarySubtle, borderColor: colors.primary },
            ]}
          >
            {displayAvatarUri && !(photoError && displayAvatarUri === user?.photoUrl) ? (
              <Image
                source={{ uri: displayAvatarUri }}
                style={styles.avatarImg}
                contentFit="cover"
                onError={() => setPhotoError(true)}
              />
            ) : (
              <Text style={[styles.avatarInitials, { color: colors.primaryBright }]}>
                {initials}
              </Text>
            )}
          </View>

          <View style={styles.identityInfo}>
            <Text
              style={[
                styles.farmerName,
                { color: colors.text, fontSize: Math.round(18 * scale) },
              ]}
            >
              {profile?.displayName ?? user?.displayName ?? t.home.defaultFarmer}
            </Text>
            <Text
              style={[
                styles.farmerEmail,
                { color: colors.textSecondary, fontSize: Math.round(13 * scale) },
              ]}
            >
              {user?.email && profile?.phone
                ? `${user.email} · ${profile.phone}`
                : user?.email ?? profile?.phone}
            </Text>
            <View style={styles.statusInline}>
              <MaterialCommunityIcons
                name={identityStatus === 'verified' ? 'check-decagram-outline' : 'account-clock-outline'}
                size={16}
                color={statusColor}
              />
              <Text
                style={[
                  styles.statusLabel,
                  { color: statusColor, fontSize: Math.round(13 * scale) },
                ]}
              >
                {statusText}
              </Text>
            </View>
          </View>
        </View>
      </M3Card>

      {/* Preferences */}
      <M3Card shape="standard">
        <Text
          style={[
            styles.sectionTitle,
            { color: colors.text, fontSize: Math.round(16 * scale) },
          ]}
        >
          {t.profile.sectionPrefs}
        </Text>

        <View style={styles.prefBlock}>
          <Text style={[styles.prefLabel, { color: colors.textSecondary }]}>
            {t.profile.language}
          </Text>
          <SegmentedButtonGroup<'fr' | 'sw'>
            value={lang}
            onChange={setLanguage}
            options={[
              { value: 'fr', label: 'Français' },
              { value: 'sw', label: 'Kiswahili' },
            ]}
          />
        </View>

        <View style={styles.prefBlock}>
          <Text style={[styles.prefLabel, { color: colors.textSecondary }]}>
            {t.profile.theme}
          </Text>
          <SegmentedButtonGroup<ThemeMode>
            value={themeMode}
            onChange={setThemeMode}
            options={[
              { value: 'auto', label: t.profile.themeAuto },
              { value: 'light', label: t.profile.themeLight },
              { value: 'dark', label: t.profile.themeDark },
            ]}
          />
        </View>

        <View style={[styles.switchRow, { borderTopColor: colors.borderSubtle }]}>
          <Text style={[styles.switchLabel, { color: colors.text, fontSize: Math.round(14.5 * scale) }]}>
            {t.profile.largeText}
          </Text>
          <Switch
            value={largeText}
            onValueChange={setLargeText}
            trackColor={{ false: colors.cardSecondary, true: colors.primary }}
          />
        </View>

        <View style={[styles.switchRow, { borderTopColor: colors.borderSubtle }]}>
          <Text style={[styles.switchLabel, { color: colors.text, fontSize: Math.round(14.5 * scale) }]}>
            {t.profile.notifications}
          </Text>
          <Switch
            value={notificationsEnabled}
            onValueChange={setNotificationsEnabled}
            trackColor={{ false: colors.cardSecondary, true: colors.primary }}
          />
        </View>

        <View style={[styles.switchRow, { borderTopColor: colors.borderSubtle }]}>
          <Text style={[styles.switchLabel, { color: colors.text, fontSize: Math.round(14.5 * scale) }]}>
            {t.profile.offlineMode}
          </Text>
          <Switch
            value={offlineModeSimulated}
            onValueChange={setOfflineModeSimulated}
            trackColor={{ false: colors.cardSecondary, true: colors.gold }}
          />
        </View>
      </M3Card>

      {/* Developer Demo Mode (Halisi Simulation) */}
      <M3Card shape="standard" tonal>
        <Text
          style={[
            styles.sectionTitle,
            { color: colors.text, fontSize: Math.round(16 * scale) },
          ]}
        >
          {t.profile.sectionDemo}
        </Text>
        <Text
          style={[
            styles.helperText,
            { color: colors.textSecondary, fontSize: Math.round(13 * scale) },
          ]}
        >
          {t.profile.demoModeHelp}
        </Text>

        <SegmentedButtonGroup<HalisiDemoMode>
          value={demoMode}
          onChange={setDemoMode}
          wrap
          options={[
            { value: 'NORMAL', label: t.profile.demoNormal },
            { value: 'ECHEC_VISAGE', label: t.profile.demoFaceFail },
            { value: 'ECHEC_RESEAU', label: t.profile.demoNetworkFail },
            { value: 'LENT', label: t.profile.demoSlow },
          ]}
        />
      </M3Card>

      {/* Account & Privacy Actions */}
      <M3Card shape="standard">
        <Text
          style={[
            styles.sectionTitle,
            { color: colors.text, fontSize: Math.round(16 * scale) },
          ]}
        >
          {t.profile.sectionAccount}
        </Text>

        <View style={styles.accountBtns}>
          <M3Button
            label={t.profile.logout}
            variant="outline"
            onPress={() => void handleLogout()}
          />
          <M3Button
            label={t.profile.deleteData}
            variant="danger"
            onPress={() => setConfirmDeleteOpen(true)}
          />
        </View>

        <View style={[styles.aboutBox, { borderTopColor: colors.borderSubtle }]}>
          <Text style={[styles.aboutTitle, { color: colors.text }]}>{t.profile.aboutTitle}</Text>
          <Text style={[styles.aboutBody, { color: colors.textSecondary }]}>
            {t.profile.aboutBody}
          </Text>
        </View>
      </M3Card>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={confirmDeleteOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmDeleteOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <SpringModalCard
            visible={confirmDeleteOpen}
            style={[
              styles.modalBox,
              { backgroundColor: colors.card, borderColor: colors.error },
            ]}
          >
            <MaterialCommunityIcons name="alert-outline" size={32} color={colors.error} />
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {t.profile.deleteWarningTitle}
            </Text>
            <Text style={[styles.modalBody, { color: colors.textSecondary }]}>
              {t.profile.deleteWarningBody}
            </Text>
            <View style={styles.modalActions}>
              <M3Button
                label={t.common.cancel}
                variant="outline"
                onPress={() => setConfirmDeleteOpen(false)}
                style={styles.modalHalf}
              />
              <M3Button
                label={t.common.confirm}
                variant="danger"
                onPress={() => void handleWipeAll()}
                style={styles.modalHalf}
              />
            </View>
          </SpringModalCard>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  pageTitle: {
    fontFamily: FONTS.displayExtraBold,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatarCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarInitials: {
    fontFamily: FONTS.displayBold,
    fontSize: 22,
  },
  identityInfo: {
    flex: 1,
    gap: 3,
  },
  farmerName: {
    fontFamily: FONTS.displayBold,
  },
  farmerEmail: {
    fontFamily: FONTS.bodyRegular,
  },
  statusInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  statusLabel: {
    fontFamily: FONTS.bodySemiBold,
  },
  sectionTitle: {
    fontFamily: FONTS.displayBold,
    marginBottom: 10,
  },
  prefBlock: {
    gap: 8,
    marginBottom: 14,
  },
  prefLabel: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 13,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderTopWidth: 1,
    minHeight: 48,
  },
  switchLabel: {
    fontFamily: FONTS.bodyMedium,
    flex: 1,
    paddingRight: 12,
  },
  helperText: {
    fontFamily: FONTS.bodyRegular,
    marginBottom: 12,
    lineHeight: 19,
  },
  accountBtns: {
    gap: 10,
  },
  aboutBox: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    gap: 4,
  },
  aboutTitle: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 14,
  },
  aboutBody: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 13,
    lineHeight: 19,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'center',
    padding: 20,
  },
  modalBox: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 22,
    gap: 10,
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
  },
  modalTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 19,
  },
  modalBody: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 14,
    lineHeight: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  modalHalf: {
    flex: 1,
  },
});
