import React, { useState } from 'react';
import { View, Text, Pressable, Modal, Share, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { FONTS, useAppTheme } from '../src/theme/tokens';
import { useAppStore } from '../src/store/useAppStore';
import { useT, formatTpl } from '../src/i18n';
import { ScreenWrapper } from '../src/components/ScreenWrapper';
import { M3Card } from '../src/components/M3Card';
import { M3Button } from '../src/components/M3Button';
import { SplitActionButton } from '../src/components/SplitActionButton';
import { RiskGauge } from '../src/components/RiskGauge';
import { HarvestTimeline } from '../src/components/HarvestTimeline';
import { CropIllustration } from '../src/components/CropIllustration';
import { SpringModalCard } from '../src/components/ScreenTransition';

export default function CreditResultScreen() {
  const router = useRouter();
  const { colors, scale } = useAppTheme();
  const { t } = useT();

  const creditRequests = useAppStore((s) => s.creditRequests);
  const selectedCreditId = useAppStore((s) => s.selectedCreditId);
  const acceptCreditOffer = useAppStore((s) => s.acceptCreditOffer);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [acceptedDone, setAcceptedDone] = useState(false);

  const record =
    creditRequests.find((c) => c.id === selectedCreditId) ?? creditRequests[0];

  if (!record) {
    return (
      <ScreenWrapper headerTitle={t.result.title} onBackPress={() => router.back()}>
        <M3Card shape="standard">
          <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
            {t.home.emptyRequestsTitle}
          </Text>
        </M3Card>
      </ScreenWrapper>
    );
  }

  const riskLabel =
    record.riskLevel === 'LOW'
      ? t.result.riskLow
      : record.riskLevel === 'MEDIUM'
      ? t.result.riskMedium
      : t.result.riskHigh;

  const handleShare = async () => {
    const summary = [
      `Mkulima Pay - ${t.credit.crops[record.crop]}`,
      `${t.result.requestedAmount}: $${record.amountUsd} USD`,
      `${t.result.duration}: ${record.durationMonths} ${t.common.months}`,
      `${t.result.monthlyInstallment}: $${record.monthlyInstallmentUsd.toFixed(2)} USD`,
      `${t.result.riskScore}: ${record.riskScore}/100 (${riskLabel})`,
    ].join('\n');

    try {
      await Share.share({ message: summary });
    } catch (err: unknown) {
      console.warn('Share error:', err);
    }
  };

  const handleConfirmAccept = async () => {
    setConfirmOpen(false);
    await acceptCreditOffer(record.id);
    setAcceptedDone(true);
  };

  if (acceptedDone) {
    return (
      <ScreenWrapper headerTitle={t.result.title}>
        <View style={styles.acceptedWrap}>
          <MaterialCommunityIcons name="check-decagram-outline" size={64} color={colors.primary} />
          <Text style={[styles.acceptedTitle, { color: colors.text, fontSize: Math.round(28 * scale) }]}>
            {t.result.acceptedTitle}
          </Text>
          <Text style={[styles.acceptedBody, { color: colors.textSecondary, fontSize: Math.round(15 * scale) }]}>
            {t.result.acceptedBody}
          </Text>
          <M3Button
            label={t.result.viewHistory}
            onPress={() => router.replace('/(tabs)/history')}
            style={styles.fullBtn}
          />
        </View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper headerTitle={t.result.title} onBackPress={() => router.back()}>
      {/* Score Gauge Card */}
      <M3Card shape="pebble">
        <RiskGauge
          score={record.riskScore}
          riskLevel={record.riskLevel}
          label={t.result.riskScore}
          riskLabel={riskLabel}
        />
      </M3Card>

      {/* Offer Summary Card */}
      <M3Card shape="leaf" tonal>
        <View style={styles.offerTop}>
          <CropIllustration crop={record.crop} size={42} />
          <View style={styles.offerMeta}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontSize: Math.round(17 * scale) }]}>
              {t.result.offerTitle}
            </Text>
            <Text style={[styles.cropName, { color: colors.textSecondary }]}>
              {t.credit.crops[record.crop]} · {record.areaHa} {t.common.ha}
            </Text>
          </View>
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metricCell}>
            <Text style={[styles.metricValue, { color: colors.primary, fontSize: Math.round(24 * scale) }]}>
              ${record.amountUsd}
            </Text>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
              {t.result.requestedAmount}
            </Text>
          </View>
          <View style={styles.metricCell}>
            <Text style={[styles.metricValue, { color: colors.text, fontSize: Math.round(24 * scale) }]}>
              {record.durationMonths} {t.common.months}
            </Text>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
              {t.result.duration}
            </Text>
          </View>
          <View style={styles.metricCell}>
            <Text style={[styles.metricValue, { color: colors.gold, fontSize: Math.round(22 * scale) }]}>
              ${record.monthlyInstallmentUsd.toFixed(0)}
            </Text>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
              {t.result.monthlyInstallment}
            </Text>
          </View>
        </View>
      </M3Card>

      {/* Reasons */}
      <M3Card shape="standard">
        <Text style={[styles.sectionTitle, { color: colors.text, fontSize: Math.round(16 * scale) }]}>
          {t.result.reasonsTitle}
        </Text>
        <View style={styles.bulletList}>
          {record.reasons.map((r) => (
            <View key={r} style={styles.bulletRow}>
              <MaterialCommunityIcons name="check" size={18} color={colors.primary} />
              <Text style={[styles.bodyText, { color: colors.textSecondary, fontSize: Math.round(14 * scale) }]}>
                {r}
              </Text>
            </View>
          ))}
        </View>
      </M3Card>

      {/* Harvest-Aligned Repayment Timeline */}
      <M3Card shape="standard">
        <Text style={[styles.sectionTitle, { color: colors.text, fontSize: Math.round(16 * scale) }]}>
          {t.result.timelineTitle}
        </Text>
        <HarvestTimeline
          schedule={record.schedule}
          harvestPeakLabel={t.result.harvestPeak}
        />
      </M3Card>

      {/* Practical Advice */}
      <M3Card shape="standard" tonal>
        <Text style={[styles.sectionTitle, { color: colors.text, fontSize: Math.round(16 * scale) }]}>
          {t.result.adviceTitle}
        </Text>
        <View style={styles.bulletList}>
          {record.advice.map((tip) => (
            <View key={tip} style={styles.bulletRow}>
              <MaterialCommunityIcons name="sprout-outline" size={18} color={colors.gold} />
              <Text style={[styles.bodyText, { color: colors.text, fontSize: Math.round(14 * scale) }]}>
                {tip}
              </Text>
            </View>
          ))}
        </View>
      </M3Card>

      {/* Action Buttons */}
      <View style={styles.actionsStack}>
        {record.status === 'pending' && (
          <M3Button
            label={t.result.acceptButton}
            onPress={() => setConfirmOpen(true)}
          />
        )}

        <SplitActionButton
          primaryLabel={t.result.editButton}
          onPrimaryPress={() => router.replace('/(tabs)/credit')}
          secondaryLabel={t.result.shareButton}
          secondaryIcon="share-variant-outline"
          onSecondaryPress={() => void handleShare()}
        />
      </View>

      {/* Confirmation Dialog */}
      <Modal
        visible={confirmOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <SpringModalCard
            visible={confirmOpen}
            style={[styles.modalBox, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>{t.result.confirmTitle}</Text>
            <Text style={[styles.modalBody, { color: colors.textSecondary }]}>
              {formatTpl(t.result.confirmBody, {
                amount: record.amountUsd,
                months: record.durationMonths,
              })}
            </Text>
            <View style={styles.modalActions}>
              <M3Button
                label={t.common.cancel}
                variant="outline"
                onPress={() => setConfirmOpen(false)}
                style={styles.modalHalf}
              />
              <M3Button
                label={t.common.confirm}
                onPress={() => void handleConfirmAccept()}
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
  offerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  offerMeta: {
    flex: 1,
  },
  sectionTitle: {
    fontFamily: FONTS.displayBold,
    marginBottom: 8,
  },
  cropName: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 13.5,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  metricCell: {
    flex: 1,
  },
  metricValue: {
    fontFamily: FONTS.displayExtraBold,
    fontVariant: ['tabular-nums'],
  },
  metricLabel: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 12,
    marginTop: 2,
  },
  bulletList: {
    gap: 10,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  bodyText: {
    flex: 1,
    fontFamily: FONTS.bodyRegular,
    lineHeight: 20,
  },
  actionsStack: {
    gap: 12,
    marginTop: 4,
  },
  acceptedWrap: {
    paddingVertical: 54,
    alignItems: 'center',
    gap: 14,
  },
  acceptedTitle: {
    fontFamily: FONTS.displayExtraBold,
    textAlign: 'center',
  },
  acceptedBody: {
    fontFamily: FONTS.bodyRegular,
    textAlign: 'center',
    lineHeight: 22,
  },
  fullBtn: {
    width: '100%',
    marginTop: 12,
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
    gap: 12,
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
    fontSize: 14.5,
    lineHeight: 21,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  modalHalf: {
    flex: 1,
  },
});
