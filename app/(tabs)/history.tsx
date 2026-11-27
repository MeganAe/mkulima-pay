import React, { useState } from 'react';
import { View, Text, Pressable, Modal, TextInput, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { FONTS, useAppTheme } from '../../src/theme/tokens';
import { useAppStore } from '../../src/store/useAppStore';
import { useT } from '../../src/i18n';
import { ScreenWrapper } from '../../src/components/ScreenWrapper';
import { SegmentedButtonGroup } from '../../src/components/SegmentedButtonGroup';
import { M3Card } from '../../src/components/M3Card';
import { M3Button } from '../../src/components/M3Button';
import { CropIllustration } from '../../src/components/CropIllustration';
import { SpringModalCard } from '../../src/components/ScreenTransition';
import { CreditRequestRecord, CreditStatus } from '../../src/types';

type HistoryFilter = 'all' | 'ongoing' | 'accepted' | 'rejected';

export default function HistoryScreen() {
  const router = useRouter();
  const { colors, scale } = useAppTheme();
  const { t } = useT();

  const creditRequests = useAppStore((s) => s.creditRequests);
  const offlineQueue = useAppStore((s) => s.offlineQueue);
  const isNetworkConnected = useAppStore((s) => s.isNetworkConnected);
  const offlineModeSimulated = useAppStore((s) => s.offlineModeSimulated);
  const isSyncingQueue = useAppStore((s) => s.isSyncingQueue);
  const setSelectedCreditId = useAppStore((s) => s.setSelectedCreditId);
  const recordRepayment = useAppStore((s) => s.recordRepayment);
  const syncOfflineQueue = useAppStore((s) => s.syncOfflineQueue);
  const removeQueuedCredit = useAppStore((s) => s.removeQueuedCredit);
  const showToast = useAppStore((s) => s.showToast);

  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [repayTarget, setRepayTarget] = useState<CreditRequestRecord | null>(null);
  const [repayAmount, setRepayAmount] = useState('');
  const [repayNote, setRepayNote] = useState('');

  const filtered = creditRequests.filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'ongoing') return item.status === 'pending' || item.status === 'repaying';
    if (filter === 'accepted') return item.status === 'accepted' || item.status === 'completed';
    if (filter === 'rejected') return item.status === 'rejected';
    return true;
  });

  const showQueued =
    offlineQueue.length > 0 && (filter === 'all' || filter === 'ongoing');
  const isOnline = isNetworkConnected && !offlineModeSimulated;

  const getStatusMeta = (status: CreditStatus) => {
    switch (status) {
      case 'accepted':
        return { label: t.history.statusAccepted, color: colors.primary, icon: 'check-circle-outline' as const };
      case 'repaying':
        return { label: t.history.statusRepaying, color: colors.gold, icon: 'progress-clock' as const };
      case 'completed':
        return { label: t.history.statusCompleted, color: colors.primaryBright, icon: 'check-all' as const };
      case 'rejected':
        return { label: t.history.statusRejected, color: colors.error, icon: 'close-circle-outline' as const };
      default:
        return { label: t.history.statusPending, color: colors.textSecondary, icon: 'clock-outline' as const };
    }
  };

  const handleSaveRepayment = async () => {
    if (!repayTarget) return;
    const numeric = Number(repayAmount);
    if (!Number.isFinite(numeric) || numeric <= 0) return;

    await recordRepayment(repayTarget.id, numeric, repayNote);
    setRepayTarget(null);
    setRepayAmount('');
    setRepayNote('');
    showToast({ message: t.history.repaymentSaved, type: 'success' });
  };

  return (
    <ScreenWrapper headerTitle={t.history.title} showHeaderAvatar>
      <SegmentedButtonGroup<HistoryFilter>
        value={filter}
        onChange={setFilter}
        wrap
        options={[
          { value: 'all', label: t.history.filterAll },
          { value: 'ongoing', label: t.history.filterOngoing },
          { value: 'accepted', label: t.history.filterAccepted },
          { value: 'rejected', label: t.history.filterRejected },
        ]}
      />

      {filtered.length === 0 && !showQueued ? (
        <M3Card shape="pebble" tonal>
          <View style={styles.emptyBox}>
            <MaterialCommunityIcons
              name="clipboard-text-outline"
              size={30}
              color={colors.textSecondary}
            />
            <Text
              style={[
                styles.emptyTitle,
                { color: colors.text, fontSize: Math.round(16 * scale) },
              ]}
            >
              {t.history.emptyTitle}
            </Text>
            <Text
              style={[
                styles.emptyBody,
                { color: colors.textSecondary, fontSize: Math.round(13.5 * scale) },
              ]}
            >
              {t.history.emptyBody}
            </Text>
          </View>
        </M3Card>
      ) : (
        <View style={styles.list}>
          {showQueued &&
            offlineQueue.map((queued) => (
              <M3Card key={queued.queueId} shape="leaf" tonal>
                <View style={styles.cardTop}>
                  <CropIllustration crop={queued.crop} size={42} />
                  <View style={styles.cardInfo}>
                    <Text
                      style={[
                        styles.cardTitle,
                        { color: colors.text, fontSize: Math.round(16.5 * scale) },
                      ]}
                    >
                      {t.credit.crops[queued.crop]} · ${queued.amountUsd}
                    </Text>
                    <Text
                      style={[
                        styles.cardMeta,
                        { color: colors.textSecondary, fontSize: Math.round(12.5 * scale) },
                      ]}
                    >
                      {queued.durationMonths} {t.common.months} ·{' '}
                      {new Date(queued.queuedAt).toLocaleDateString()}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => void removeQueuedCredit(queued.queueId)}
                    accessibilityRole="button"
                    accessibilityLabel={t.history.removeQueued}
                    style={styles.removeBtn}
                  >
                    <MaterialCommunityIcons
                      name="trash-can-outline"
                      size={20}
                      color={colors.textSecondary}
                    />
                  </Pressable>
                </View>

                <View style={[styles.cardFooter, { borderTopColor: colors.borderSubtle }]}>
                  <View style={styles.statusRow}>
                    <MaterialCommunityIcons
                      name="cloud-upload-outline"
                      size={16}
                      color={colors.gold}
                    />
                    <Text
                      style={[
                        styles.statusText,
                        { color: colors.gold, fontSize: Math.round(13 * scale) },
                      ]}
                    >
                      {t.history.statusQueuedOffline}
                    </Text>
                  </View>

                  {isOnline && (
                    <Pressable
                      disabled={isSyncingQueue}
                      onPress={() => void syncOfflineQueue()}
                      accessibilityRole="button"
                      style={styles.syncInlineBtn}
                    >
                      <Text
                        style={[
                          styles.syncInlineText,
                          {
                            color: colors.isDark ? colors.primaryBright : colors.primary,
                            fontSize: Math.round(13 * scale),
                          },
                        ]}
                      >
                        {t.common.syncNow}
                      </Text>
                    </Pressable>
                  )}
                </View>
              </M3Card>
            ))}

          {filtered.map((item) => {
            const meta = getStatusMeta(item.status);
            const canRepay = item.status === 'accepted' || item.status === 'repaying';
            const totalDue = Math.round(item.monthlyInstallmentUsd * item.durationMonths * 100) / 100;

            return (
              <M3Card
                key={item.id}
                shape="standard"
                onPress={() => {
                  setSelectedCreditId(item.id);
                  router.push('/credit-result');
                }}
              >
                <View style={styles.cardTop}>
                  <CropIllustration crop={item.crop} size={42} />
                  <View style={styles.cardInfo}>
                    <Text
                      style={[
                        styles.cardTitle,
                        { color: colors.text, fontSize: Math.round(16.5 * scale) },
                      ]}
                    >
                      {t.credit.crops[item.crop]} · ${item.amountUsd}
                    </Text>
                    <Text
                      style={[
                        styles.cardMeta,
                        { color: colors.textSecondary, fontSize: Math.round(12.5 * scale) },
                      ]}
                    >
                      {item.durationMonths} {t.common.months} · {new Date(item.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
                </View>

                <View style={[styles.cardFooter, { borderTopColor: colors.borderSubtle }]}>
                  <View style={styles.statusRow}>
                    <MaterialCommunityIcons name={meta.icon} size={16} color={meta.color} />
                    <Text
                      style={[
                        styles.statusText,
                        { color: meta.color, fontSize: Math.round(13 * scale) },
                      ]}
                    >
                      {meta.label}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.paidText,
                      { color: colors.textSecondary, fontSize: Math.round(12.5 * scale) },
                    ]}
                  >
                    ${item.paidAmountUsd.toFixed(0)} / ${totalDue.toFixed(0)}
                  </Text>
                </View>

                {canRepay && (
                  <Pressable
                    onPress={() => {
                      setRepayTarget(item);
                      setRepayAmount(String(item.monthlyInstallmentUsd));
                    }}
                    style={[
                      styles.repayBtn,
                      { backgroundColor: colors.primarySubtle },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name="cash-plus"
                      size={18}
                      color={colors.isDark ? colors.primaryBright : colors.primary}
                    />
                    <Text
                      style={[
                        styles.repayBtnText,
                        {
                          color: colors.isDark ? colors.primaryBright : colors.primary,
                          fontSize: Math.round(13.5 * scale),
                        },
                      ]}
                    >
                      {t.history.recordRepayment}
                    </Text>
                  </Pressable>
                )}
              </M3Card>
            );
          })}
        </View>
      )}

      {/* Repayment Modal */}
      <Modal
        visible={Boolean(repayTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setRepayTarget(null)}
      >
        <View style={styles.modalOverlay}>
          <SpringModalCard
            visible={Boolean(repayTarget)}
            style={[
              styles.modalBox,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text
              style={[
                styles.modalTitle,
                { color: colors.text, fontSize: Math.round(19 * scale) },
              ]}
            >
              {t.history.recordRepayment}
            </Text>

            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
              {t.history.repaymentAmount}
            </Text>
            <TextInput
              value={repayAmount}
              onChangeText={setRepayAmount}
              keyboardType="numeric"
              style={[
                styles.input,
                {
                  backgroundColor: colors.backgroundSecondary,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
              {t.history.repaymentNote}
            </Text>
            <TextInput
              value={repayNote}
              onChangeText={setRepayNote}
              placeholder={t.history.repaymentNote}
              placeholderTextColor={colors.textDisabled}
              style={[
                styles.input,
                {
                  backgroundColor: colors.backgroundSecondary,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <View style={styles.modalActions}>
              <M3Button
                label={t.common.cancel}
                variant="outline"
                onPress={() => setRepayTarget(null)}
                style={styles.modalHalf}
              />
              <M3Button
                label={t.common.save}
                onPress={() => void handleSaveRepayment()}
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
  emptyBox: {
    gap: 8,
  },
  emptyTitle: {
    fontFamily: FONTS.displaySemiBold,
  },
  emptyBody: {
    fontFamily: FONTS.bodyRegular,
    lineHeight: 20,
  },
  list: {
    gap: 12,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardInfo: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    fontFamily: FONTS.displaySemiBold,
    fontVariant: ['tabular-nums'],
  },
  cardMeta: {
    fontFamily: FONTS.bodyRegular,
  },
  cardFooter: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusText: {
    fontFamily: FONTS.bodySemiBold,
  },
  paidText: {
    fontFamily: FONTS.bodyMedium,
    fontVariant: ['tabular-nums'],
  },
  removeBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncInlineBtn: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  syncInlineText: {
    fontFamily: FONTS.bodySemiBold,
  },
  repayBtn: {
    marginTop: 12,
    minHeight: 44,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  repayBtnText: {
    fontFamily: FONTS.bodySemiBold,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  modalBox: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    gap: 10,
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
  },
  modalTitle: {
    fontFamily: FONTS.displayBold,
    marginBottom: 4,
  },
  inputLabel: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 13,
  },
  input: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontFamily: FONTS.bodyRegular,
    fontSize: 15,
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
