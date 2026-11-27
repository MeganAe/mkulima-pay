import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { FONTS, useAppTheme } from '../../src/theme/tokens';
import { useAppStore } from '../../src/store/useAppStore';
import { useT } from '../../src/i18n';
import { ScreenWrapper } from '../../src/components/ScreenWrapper';
import { M3Card } from '../../src/components/M3Card';
import { FluidLightCard } from '../../src/components/FluidLightCard';
import { CropIllustration } from '../../src/components/CropIllustration';
import { SkeletonBox } from '../../src/components/StatusViews';

export default function HomeScreen() {
  const router = useRouter();
  const { colors, scale } = useAppTheme();
  const { t } = useT();
  const reducedMotion = useReducedMotion();

  const hydrated = useAppStore((s) => s.hydrated);
  const user = useAppStore((s) => s.user);
  const profile = useAppStore((s) => s.profile);
  const creditRequests = useAppStore((s) => s.creditRequests);
  const offlineQueue = useAppStore((s) => s.offlineQueue);
  const repayments = useAppStore((s) => s.repayments);
  const setSelectedCreditId = useAppStore((s) => s.setSelectedCreditId);

  const identityStatus = profile?.identityStatus ?? 'unverified';
  const isVerified = identityStatus === 'verified';
  const farmerName =
    profile?.firstName || user?.displayName?.split(' ')[0] || t.home.defaultFarmer;

  const statusConfig = (() => {
    switch (identityStatus) {
      case 'verified':
        return {
          label: t.home.statusVerified,
          color: colors.primary,
          icon: 'check-decagram-outline' as const,
        };
      case 'pending':
        return {
          label: t.home.statusPending,
          color: colors.gold,
          icon: 'clock-outline' as const,
        };
      default:
        return {
          label: t.home.statusUnverified,
          color: colors.error,
          icon: 'alert-circle-outline' as const,
        };
    }
  })();

  const activeLoans = creditRequests.filter(
    (c) => c.status === 'accepted' || c.status === 'repaying'
  );
  const totalDue = activeLoans.reduce(
    (sum, c) => sum + c.monthlyInstallmentUsd * c.durationMonths,
    0
  );
  const totalPaid = activeLoans.reduce((sum, c) => sum + c.paidAmountUsd, 0);
  const remainingBalance = Math.max(0, Math.round((totalDue - totalPaid) * 100) / 100);

  if (!hydrated) {
    return (
      <ScreenWrapper headerTitle={t.appName} showBrandLogo showHeaderAvatar>
        <SkeletonBox height={128} />
        <SkeletonBox height={84} />
        <SkeletonBox height={84} />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper headerTitle={t.appName} showBrandLogo showHeaderAvatar>
      {/* Minimalist Architectural Hero Greeting Card (no background photo) */}
      <FluidLightCard delay={40}>
        <Text
          style={[
            styles.greetingSub,
            { color: colors.textSecondary, fontSize: Math.round(13.5 * scale) },
          ]}
        >
          {t.home.greeting}
        </Text>
        <Text
          style={[
            styles.farmerName,
            { color: colors.text, fontSize: Math.round(32 * scale) },
          ]}
        >
          {farmerName}
        </Text>

        <View style={[styles.dividerLine, { backgroundColor: colors.borderSubtle }]} />

        {/* Bare colored status text + bare icon */}
        <View style={styles.statusLine}>
          <MaterialCommunityIcons
            name={statusConfig.icon}
            size={18}
            color={statusConfig.color}
          />
          <Text
            style={[
              styles.statusText,
              { color: statusConfig.color, fontSize: Math.round(13.5 * scale) },
            ]}
          >
            {t.home.identityLabel} · {statusConfig.label}
          </Text>
        </View>
      </FluidLightCard>

      {/* Active balance summary when farmer has active financing */}
      {activeLoans.length > 0 && (
        <Animated.View
          entering={reducedMotion ? undefined : FadeInDown.delay(90).duration(340)}
        >
          <M3Card shape="pebble" tonal>
            <Text
              style={[
                styles.sectionLabel,
                { color: colors.textSecondary, fontSize: Math.round(12.5 * scale) },
              ]}
            >
              {t.home.balanceTitle}
            </Text>
            <View style={styles.balanceRow}>
              <View>
                <Text
                  style={[
                    styles.balanceAmount,
                    { color: colors.text, fontSize: Math.round(28 * scale) },
                  ]}
                >
                  ${remainingBalance.toFixed(2)}
                </Text>
                <Text
                  style={[
                    styles.balanceSub,
                    { color: colors.textSecondary, fontSize: Math.round(12.5 * scale) },
                  ]}
                >
                  {t.home.balanceRemaining}
                </Text>
              </View>
              <View style={styles.balanceRight}>
                <Text
                  style={[
                    styles.paidAmount,
                    { color: colors.primary, fontSize: Math.round(18 * scale) },
                  ]}
                >
                  ${totalPaid.toFixed(2)}
                </Text>
                <Text
                  style={[
                    styles.balanceSub,
                    { color: colors.textSecondary, fontSize: Math.round(12.5 * scale) },
                  ]}
                >
                  {t.home.balancePaid}
                </Text>
              </View>
            </View>

            {repayments.length > 0 && (
              <View style={[styles.txSection, { borderTopColor: colors.borderSubtle }]}>
                <Text
                  style={[
                    styles.txHeader,
                    { color: colors.textSecondary, fontSize: Math.round(12 * scale) },
                  ]}
                >
                  {t.home.recentTransactions}
                </Text>
                {repayments.slice(0, 2).map((tx) => (
                  <View key={tx.id} style={styles.txRow}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.txNote,
                        { color: colors.text, fontSize: Math.round(13.5 * scale) },
                      ]}
                    >
                      {tx.note}
                    </Text>
                    <Text
                      style={[
                        styles.txVal,
                        { color: colors.primary, fontSize: Math.round(14 * scale) },
                      ]}
                    >
                      -${tx.amountUsd.toFixed(2)}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </M3Card>
        </Animated.View>
      )}

      {/* Three Action Cards with bare icon & bare chevron */}
      <Animated.View
        entering={reducedMotion ? undefined : FadeInDown.delay(130).duration(360)}
        style={styles.actionStack}
      >
        <M3Card
          shape="leaf"
          onPress={() => router.push('/enrollment')}
          accessibilityLabel={t.home.actionEnrollTitle}
        >
          <View style={styles.actionRow}>
            <MaterialCommunityIcons
              name="account-card-outline"
              size={25}
              color={colors.primary}
            />
            <View style={styles.actionBody}>
              <Text
                style={[
                  styles.actionTitle,
                  { color: colors.text, fontSize: Math.round(16 * scale) },
                ]}
              >
                {t.home.actionEnrollTitle}
              </Text>
              <Text
                style={[
                  styles.actionSub,
                  { color: colors.textSecondary, fontSize: Math.round(13 * scale) },
                ]}
              >
                {t.home.actionEnrollSub}
              </Text>
            </View>
            <MaterialCommunityIcons
              name="chevron-right"
              size={22}
              color={colors.textSecondary}
            />
          </View>
        </M3Card>

        <M3Card
          shape="standard"
          onPress={() => router.push('/verify')}
          accessibilityLabel={t.home.actionVerifyTitle}
        >
          <View style={styles.actionRow}>
            <MaterialCommunityIcons
              name="face-recognition"
              size={25}
              color={colors.gold}
            />
            <View style={styles.actionBody}>
              <Text
                style={[
                  styles.actionTitle,
                  { color: colors.text, fontSize: Math.round(16 * scale) },
                ]}
              >
                {t.home.actionVerifyTitle}
              </Text>
              <Text
                style={[
                  styles.actionSub,
                  { color: colors.textSecondary, fontSize: Math.round(13 * scale) },
                ]}
              >
                {t.home.actionVerifySub}
              </Text>
            </View>
            <MaterialCommunityIcons
              name="chevron-right"
              size={22}
              color={colors.textSecondary}
            />
          </View>
        </M3Card>

        <M3Card
          shape="leaf"
          disabled={!isVerified}
          onPress={() => {
            if (isVerified) {
              router.push('/(tabs)/credit');
            }
          }}
          accessibilityLabel={t.home.actionCreditTitle}
        >
          <View style={styles.actionRow}>
            <MaterialCommunityIcons
              name={isVerified ? 'sprout' : 'lock-outline'}
              size={25}
              color={isVerified ? colors.primaryBright : colors.textDisabled}
            />
            <View style={styles.actionBody}>
              <Text
                style={[
                  styles.actionTitle,
                  {
                    color: isVerified ? colors.text : colors.textSecondary,
                    fontSize: Math.round(16 * scale),
                  },
                ]}
              >
                {t.home.actionCreditTitle}
              </Text>
              <Text
                style={[
                  styles.actionSub,
                  {
                    color: isVerified ? colors.textSecondary : colors.error,
                    fontSize: Math.round(13 * scale),
                  },
                ]}
              >
                {isVerified ? t.home.actionCreditSub : t.home.actionCreditLocked}
              </Text>
            </View>
            <MaterialCommunityIcons
              name="chevron-right"
              size={22}
              color={isVerified ? colors.textSecondary : colors.textDisabled}
            />
          </View>
        </M3Card>
      </Animated.View>

      {/* My Requests Section */}
      <Animated.View
        entering={reducedMotion ? undefined : FadeInDown.delay(190).duration(360)}
        style={styles.requestsSection}
      >
        <Text
          style={[
            styles.requestsTitle,
            { color: colors.text, fontSize: Math.round(18 * scale) },
          ]}
        >
          {t.home.myRequests}
        </Text>

        {creditRequests.length === 0 && offlineQueue.length === 0 ? (
          <M3Card shape="standard" tonal>
            <View style={styles.emptyBox}>
              <MaterialCommunityIcons
                name="seed-outline"
                size={28}
                color={colors.textSecondary}
              />
              <Text
                style={[
                  styles.emptyTitle,
                  { color: colors.text, fontSize: Math.round(15 * scale) },
                ]}
              >
                {t.home.emptyRequestsTitle}
              </Text>
              <Text
                style={[
                  styles.emptyBody,
                  { color: colors.textSecondary, fontSize: Math.round(13 * scale) },
                ]}
              >
                {t.home.emptyRequestsBody}
              </Text>
            </View>
          </M3Card>
        ) : (
          <View style={styles.requestList}>
            {offlineQueue.slice(0, 3).map((queued) => (
              <Pressable
                key={queued.queueId}
                onPress={() => router.push('/(tabs)/history')}
                style={({ pressed }) => [
                  styles.requestRow,
                  {
                    backgroundColor: colors.cardSecondary,
                    borderColor: colors.gold,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <CropIllustration crop={queued.crop} size={38} />
                <View style={styles.actionBody}>
                  <Text
                    style={[
                      styles.reqTitle,
                      { color: colors.text, fontSize: Math.round(15 * scale) },
                    ]}
                  >
                    {t.credit.crops[queued.crop]} · ${queued.amountUsd}
                  </Text>
                  <Text
                    style={[
                      styles.reqSub,
                      { color: colors.gold, fontSize: Math.round(12.5 * scale) },
                    ]}
                  >
                    {t.history.statusQueuedOffline}
                  </Text>
                </View>
                <MaterialCommunityIcons
                  name="cloud-upload-outline"
                  size={20}
                  color={colors.gold}
                />
              </Pressable>
            ))}

            {creditRequests.slice(0, 4).map((req) => (
              <Pressable
                key={req.id}
                onPress={() => {
                  setSelectedCreditId(req.id);
                  router.push('/credit-result');
                }}
                style={({ pressed }) => [
                  styles.requestRow,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.borderSubtle,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <CropIllustration crop={req.crop} size={38} />
                <View style={styles.actionBody}>
                  <Text
                    style={[
                      styles.reqTitle,
                      { color: colors.text, fontSize: Math.round(15 * scale) },
                    ]}
                  >
                    {t.credit.crops[req.crop]} · ${req.amountUsd}
                  </Text>
                  <Text
                    style={[
                      styles.reqSub,
                      { color: colors.textSecondary, fontSize: Math.round(12.5 * scale) },
                    ]}
                  >
                    {req.durationMonths} {t.common.months} · {new Date(req.createdAt).toLocaleDateString()}
                  </Text>
                </View>
                <MaterialCommunityIcons
                  name="chevron-right"
                  size={22}
                  color={colors.textSecondary}
                />
              </Pressable>
            ))}
          </View>
        )}
      </Animated.View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  greetingSub: {
    fontFamily: FONTS.bodyMedium,
  },
  farmerName: {
    fontFamily: FONTS.displayExtraBold,
    letterSpacing: -0.5,
    marginTop: 2,
  },
  dividerLine: {
    height: 1,
    marginVertical: 14,
  },
  statusLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusText: {
    fontFamily: FONTS.bodySemiBold,
  },
  sectionLabel: {
    fontFamily: FONTS.bodyMedium,
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 6,
  },
  balanceAmount: {
    fontFamily: FONTS.displayExtraBold,
    fontVariant: ['tabular-nums'],
  },
  balanceRight: {
    alignItems: 'flex-end',
  },
  paidAmount: {
    fontFamily: FONTS.displayBold,
    fontVariant: ['tabular-nums'],
  },
  balanceSub: {
    fontFamily: FONTS.bodyRegular,
  },
  txSection: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 6,
  },
  txHeader: {
    fontFamily: FONTS.bodyMedium,
    marginBottom: 2,
  },
  txRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  txNote: {
    fontFamily: FONTS.bodyRegular,
    flex: 1,
  },
  txVal: {
    fontFamily: FONTS.bodySemiBold,
    fontVariant: ['tabular-nums'],
  },
  actionStack: {
    gap: 12,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 44,
  },
  actionBody: {
    flex: 1,
    gap: 2,
  },
  actionTitle: {
    fontFamily: FONTS.displaySemiBold,
  },
  actionSub: {
    fontFamily: FONTS.bodyRegular,
    lineHeight: 19,
  },
  requestsSection: {
    gap: 10,
    marginTop: 4,
  },
  requestsTitle: {
    fontFamily: FONTS.displayBold,
  },
  emptyBox: {
    alignItems: 'flex-start',
    gap: 6,
  },
  emptyTitle: {
    fontFamily: FONTS.displaySemiBold,
    marginTop: 4,
  },
  emptyBody: {
    fontFamily: FONTS.bodyRegular,
    lineHeight: 20,
  },
  requestList: {
    gap: 10,
  },
  requestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    minHeight: 68,
  },
  reqTitle: {
    fontFamily: FONTS.bodySemiBold,
    fontVariant: ['tabular-nums'],
  },
  reqSub: {
    fontFamily: FONTS.bodyRegular,
  },
});
