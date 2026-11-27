import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  StyleSheet,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { FONTS, useAppTheme } from '../../src/theme/tokens';
import { useAppStore } from '../../src/store/useAppStore';
import { useT, formatTpl } from '../../src/i18n';
import { requestCreditAssistantReply } from '../../src/services/assistant';
import { ScreenWrapper } from '../../src/components/ScreenWrapper';
import { WavyProgress } from '../../src/components/WavyProgress';
import { M3Button } from '../../src/components/M3Button';
import { M3Card } from '../../src/components/M3Card';
import { CropIllustration } from '../../src/components/CropIllustration';
import { SegmentedButtonGroup } from '../../src/components/SegmentedButtonGroup';
import { ChatMessage, CreditDraft, CreditPurpose, CropType } from '../../src/types';

type QuestionKey = keyof CreditDraft;

const QUESTION_ORDER: QuestionKey[] = [
  'crop',
  'areaHa',
  'harvestMonth',
  'experienceYears',
  'monthlyIncomeUsd',
  'amountUsd',
  'durationMonths',
  'purpose',
];

const CROPS: CropType[] = ['maize', 'cassava', 'beans', 'rice', 'coffee', 'banana', 'other'];
const PURPOSES: CreditPurpose[] = ['seeds', 'tools', 'fertilizer', 'storage'];

const MONTHS_SHORT_FR = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
const MONTHS_SHORT_SW = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ago', 'Sep', 'Okt', 'Nov', 'Des'];

interface WebSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export default function CreditAssistantScreen() {
  const router = useRouter();
  const { colors, scale } = useAppTheme();
  const { t, lang } = useT();

  const profile = useAppStore((s) => s.profile);
  const creditDraft = useAppStore((s) => s.creditDraft);
  const setCreditDraft = useAppStore((s) => s.setCreditDraft);
  const submitCreditApplication = useAppStore((s) => s.submitCreditApplication);
  const showToast = useAppStore((s) => s.showToast);

  const isVerified = profile?.identityStatus === 'verified';

  const initialStep = useMemo(() => {
    const firstMissing = QUESTION_ORDER.findIndex((k) => creditDraft[k] === undefined);
    return firstMissing === -1 ? 7 : firstMissing;
  }, []);

  const [stepIdx, setStepIdx] = useState<number>(initialStep);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'init_q0',
      sender: 'assistant',
      text: t.credit.questions[QUESTION_ORDER[initialStep]],
      stepIndex: initialStep,
      createdAt: new Date().toISOString(),
    },
  ]);

  const [typing, setTyping] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [areaValue, setAreaValue] = useState<number>(creditDraft.areaHa ?? 1.5);
  const [amountValue, setAmountValue] = useState<number>(creditDraft.amountUsd ?? 250);
  const [numericInput, setNumericInput] = useState('');
  const [listening, setListening] = useState(false);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const recognitionRef = useRef<WebSpeechRecognition | null>(null);

  const hasWebSpeech = useMemo(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
    const w = window as unknown as Record<string, unknown>;
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages, typing]);

  if (!isVerified) {
    return (
      <ScreenWrapper headerTitle={t.credit.title} showHeaderAvatar>
        <M3Card shape="leaf">
          <View style={styles.lockedBox}>
            <MaterialCommunityIcons name="lock-outline" size={38} color={colors.gold} />
            <Text style={[styles.lockedTitle, { color: colors.text, fontSize: Math.round(20 * scale) }]}>
              {t.credit.lockedTitle}
            </Text>
            <Text style={[styles.lockedBody, { color: colors.textSecondary, fontSize: Math.round(14.5 * scale) }]}>
              {t.credit.lockedBody}
            </Text>
            <M3Button
              label={t.credit.lockedButton}
              onPress={() => router.push('/verify')}
              style={styles.fullWidth}
            />
          </View>
        </M3Card>
      </ScreenWrapper>
    );
  }

  const currentKey = QUESTION_ORDER[stepIdx];
  const allComplete = QUESTION_ORDER.every((k) => creditDraft[k] !== undefined);

  const handleAnswer = async (
    key: QuestionKey,
    value: string | number,
    displayLabel: string
  ) => {
    const updatedDraft: CreditDraft = { ...creditDraft, [key]: value };
    setCreditDraft({ [key]: value });
    setNumericInput('');

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      sender: 'user',
      text: displayLabel,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setTyping(true);

    const assistantRes = await requestCreditAssistantReply({
      language: lang,
      stepIndex: stepIdx,
      questionKey: key,
      userAnswer: displayLabel,
      farmerName: profile?.firstName,
      collectedContext: updatedDraft as Record<string, string | number | undefined>,
    });

    const nextIdx = Math.min(7, stepIdx + 1);
    const nextQuestionText =
      stepIdx < 7 ? `\n${t.credit.questions[QUESTION_ORDER[nextIdx]]}` : '';

    const assistantMsg: ChatMessage = {
      id: `a_${Date.now()}`,
      sender: 'assistant',
      text: `${assistantRes.reply}${nextQuestionText}`,
      isAutoFallback: assistantRes.isAutoFallback,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, assistantMsg]);
    setTyping(false);
    if (stepIdx < 7) {
      setStepIdx(nextIdx);
    }
  };

  const handleVoiceToggle = () => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const w = window as unknown as Record<string, new () => WebSpeechRecognition>;
    const SpeechCtor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!SpeechCtor) return;

    const rec = new SpeechCtor();
    rec.lang = lang === 'sw' ? 'sw-KE' : 'fr-FR';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      const transcript = ev.results[0]?.[0]?.transcript ?? '';
      const digits = transcript.replace(/[^0-9.]/g, '');
      if (digits) setNumericInput(digits);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleEvaluate = async () => {
    if (
      !creditDraft.crop ||
      !creditDraft.areaHa ||
      !creditDraft.harvestMonth ||
      creditDraft.experienceYears === undefined ||
      creditDraft.monthlyIncomeUsd === undefined ||
      !creditDraft.amountUsd ||
      !creditDraft.durationMonths ||
      !creditDraft.purpose
    ) {
      return;
    }

    setSubmitting(true);
    try {
      const record = await submitCreditApplication({
        crop: creditDraft.crop,
        areaHa: creditDraft.areaHa,
        harvestMonth: creditDraft.harvestMonth,
        experienceYears: creditDraft.experienceYears,
        monthlyIncomeUsd: creditDraft.monthlyIncomeUsd,
        amountUsd: creditDraft.amountUsd,
        durationMonths: creditDraft.durationMonths,
        purpose: creditDraft.purpose,
        language: lang,
      });

      if (record) {
        router.push('/credit-result');
      } else {
        router.replace('/(tabs)/history');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t.common.errorGeneric;
      showToast({
        message: msg,
        type: 'error',
        onRetry: () => void handleEvaluate(),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const monthsList = lang === 'sw' ? MONTHS_SHORT_SW : MONTHS_SHORT_FR;

  return (
    <ScreenWrapper scrollable={false} headerTitle={t.credit.title} showHeaderAvatar>
      <View style={styles.topHeader}>
        <Text style={[styles.progressLabel, { color: colors.textSecondary, fontSize: Math.round(13 * scale) }]}>
          {formatTpl(t.credit.questionProgress, { current: stepIdx + 1 })}
        </Text>
        <WavyProgress progress={(stepIdx + 1) / 8} />
      </View>

      {/* Chat Conversation Stream */}
      <ScrollView
        ref={scrollRef}
        style={styles.chatScroll}
        contentContainerStyle={styles.chatContent}
        showsVerticalScrollIndicator={false}
      >
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <View
              key={msg.id}
              style={[
                styles.bubble,
                isUser ? styles.bubbleUser : styles.bubbleAssistant,
                {
                  backgroundColor: isUser ? colors.primarySubtle : colors.card,
                  borderColor: isUser ? colors.primary : colors.borderSubtle,
                },
              ]}
            >
              <Text
                style={[
                  styles.bubbleText,
                  { color: colors.text, fontSize: Math.round(14.5 * scale) },
                ]}
              >
                {msg.text}
              </Text>
              {msg.isAutoFallback && (
                <Text style={[styles.autoTag, { color: colors.gold }]}>
                  {t.credit.autoFallbackTag}
                </Text>
              )}
            </View>
          );
        })}

        {typing && (
          <View style={[styles.bubble, styles.bubbleAssistant, { backgroundColor: colors.card, borderColor: colors.borderSubtle }]}>
            <Text style={[styles.typingText, { color: colors.textSecondary }]}>
              {t.credit.typing}
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Interactive Agricultural Input Deck */}
      <View
        style={[
          styles.widgetDeck,
          { backgroundColor: colors.backgroundSecondary, borderTopColor: colors.borderSubtle },
        ]}
      >
        {currentKey === 'crop' && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cropStrip}>
            {CROPS.map((crop) => {
              const selected = creditDraft.crop === crop;
              return (
                <Pressable
                  key={crop}
                  onPress={() => void handleAnswer('crop', crop, t.credit.crops[crop])}
                  style={[
                    styles.cropCard,
                    {
                      backgroundColor: selected ? colors.primarySubtle : colors.card,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <CropIllustration crop={crop} size={36} />
                  <Text style={[styles.cropLabel, { color: colors.text }]}>
                    {t.credit.crops[crop]}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {currentKey === 'areaHa' && (
          <View style={styles.stepperBlock}>
            <View style={styles.stepperRow}>
              <Pressable
                onPress={() => setAreaValue((v) => Math.max(0.5, Math.round((v - 0.5) * 10) / 10))}
                style={[styles.stepBtn, { backgroundColor: colors.card }]}
              >
                <MaterialCommunityIcons name="minus" size={22} color={colors.text} />
              </Pressable>
              <Text style={[styles.stepperValue, { color: colors.primary }]}>
                {areaValue.toFixed(1)} {t.common.ha}
              </Text>
              <Pressable
                onPress={() => setAreaValue((v) => Math.min(50, Math.round((v + 0.5) * 10) / 10))}
                style={[styles.stepBtn, { backgroundColor: colors.card }]}
              >
                <MaterialCommunityIcons name="plus" size={22} color={colors.text} />
              </Pressable>
            </View>
            <M3Button
              label={`${t.common.confirm} (${areaValue.toFixed(1)} ${t.common.ha})`}
              onPress={() => void handleAnswer('areaHa', areaValue, `${areaValue.toFixed(1)} ${t.common.ha}`)}
            />
          </View>
        )}

        {currentKey === 'harvestMonth' && (
          <View style={styles.monthGrid}>
            {monthsList.map((label, idx) => (
              <Pressable
                key={label}
                onPress={() => void handleAnswer('harvestMonth', idx + 1, label)}
                style={[
                  styles.monthChip,
                  {
                    backgroundColor: creditDraft.harvestMonth === idx + 1 ? colors.primary : colors.card,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.monthLabel,
                    { color: creditDraft.harvestMonth === idx + 1 ? colors.onPrimary : colors.text },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        {(currentKey === 'experienceYears' || currentKey === 'monthlyIncomeUsd') && (
          <View style={styles.numericBlock}>
            <View style={styles.quickRow}>
              {(currentKey === 'experienceYears' ? [1, 3, 5, 10] : [80, 150, 300, 500]).map((preset) => (
                <Pressable
                  key={preset}
                  onPress={() =>
                    void handleAnswer(
                      currentKey,
                      preset,
                      currentKey === 'experienceYears' ? `${preset} ans` : `$${preset}`
                    )
                  }
                  style={[styles.quickBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <Text style={[styles.quickText, { color: colors.text }]}>
                    {currentKey === 'experienceYears' ? `${preset} ans` : `$${preset}`}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.inputRow}>
              <TextInput
                value={numericInput}
                onChangeText={setNumericInput}
                keyboardType="numeric"
                placeholder={t.credit.inputPlaceholder}
                placeholderTextColor={colors.textDisabled}
                style={[
                  styles.chatInput,
                  { backgroundColor: colors.card, borderColor: colors.border, color: colors.text },
                ]}
              />
              {hasWebSpeech && (
                <Pressable
                  onPress={handleVoiceToggle}
                  accessibilityLabel={listening ? t.credit.voiceStop : t.credit.voiceStart}
                  style={[
                    styles.micBtn,
                    { backgroundColor: listening ? colors.errorSubtle : colors.card },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={listening ? 'microphone-off' : 'microphone-outline'}
                    size={22}
                    color={listening ? colors.error : colors.primary}
                  />
                </Pressable>
              )}
              <M3Button
                label={t.credit.send}
                disabled={!numericInput || Number.isNaN(Number(numericInput))}
                onPress={() => {
                  const val = Math.max(0, Number(numericInput));
                  void handleAnswer(
                    currentKey,
                    val,
                    currentKey === 'experienceYears' ? `${val} ans` : `$${val}`
                  );
                }}
              />
            </View>
          </View>
        )}

        {currentKey === 'amountUsd' && (
          <View style={styles.stepperBlock}>
            <View style={styles.stepperRow}>
              <Pressable
                onPress={() => setAmountValue((v) => Math.max(50, v - 50))}
                style={[styles.stepBtn, { backgroundColor: colors.card }]}
              >
                <MaterialCommunityIcons name="minus" size={22} color={colors.text} />
              </Pressable>
              <Text style={[styles.stepperValue, { color: colors.gold }]}>
                ${amountValue} USD
              </Text>
              <Pressable
                onPress={() => setAmountValue((v) => Math.min(2000, v + 50))}
                style={[styles.stepBtn, { backgroundColor: colors.card }]}
              >
                <MaterialCommunityIcons name="plus" size={22} color={colors.text} />
              </Pressable>
            </View>
            <M3Button
              label={`${t.common.confirm} ($${amountValue} USD)`}
              onPress={() => void handleAnswer('amountUsd', amountValue, `$${amountValue} USD`)}
            />
          </View>
        )}

        {currentKey === 'durationMonths' && (
          <SegmentedButtonGroup<number>
            value={creditDraft.durationMonths}
            onChange={(val) =>
              void handleAnswer('durationMonths', val, `${val} ${t.common.months}`)
            }
            options={[
              { value: 3, label: `3 ${t.common.months}` },
              { value: 6, label: `6 ${t.common.months}` },
              { value: 9, label: `9 ${t.common.months}` },
              { value: 12, label: `12 ${t.common.months}` },
            ]}
          />
        )}

        {currentKey === 'purpose' && (
          <View style={styles.purposeWrap}>
            <SegmentedButtonGroup<CreditPurpose>
              value={creditDraft.purpose}
              onChange={(val) =>
                void handleAnswer('purpose', val, t.credit.purposes[val])
              }
              wrap
              options={PURPOSES.map((p) => ({ value: p, label: t.credit.purposes[p] }))}
            />
          </View>
        )}

        {allComplete && (
          <View style={styles.evalWrap}>
            <M3Button
              label={t.credit.evaluateButton}
              loading={submitting}
              onPress={() => void handleEvaluate()}
            />
          </View>
        )}
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  topHeader: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 6,
  },
  pageTitle: {
    fontFamily: FONTS.displayExtraBold,
  },
  progressLabel: {
    fontFamily: FONTS.bodyMedium,
  },
  lockedBox: {
    alignItems: 'flex-start',
    gap: 10,
  },
  lockedTitle: {
    fontFamily: FONTS.displayBold,
  },
  lockedBody: {
    fontFamily: FONTS.bodyRegular,
    lineHeight: 21,
  },
  fullWidth: {
    width: '100%',
    marginTop: 8,
  },
  chatScroll: {
    flex: 1,
    paddingHorizontal: 16,
  },
  chatContent: {
    paddingVertical: 10,
    gap: 10,
  },
  bubble: {
    maxWidth: '86%',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
  },
  bubbleAssistant: {
    alignSelf: 'flex-start',
    borderTopLeftRadius: 6,
    borderTopRightRadius: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  bubbleUser: {
    alignSelf: 'flex-end',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 6,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  bubbleText: {
    fontFamily: FONTS.bodyRegular,
    lineHeight: 21,
  },
  autoTag: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 11,
    marginTop: 6,
  },
  typingText: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 13,
  },
  widgetDeck: {
    padding: 14,
    borderTopWidth: 1,
    gap: 10,
  },
  cropStrip: {
    gap: 10,
    paddingVertical: 4,
  },
  cropCard: {
    width: 96,
    minHeight: 86,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    gap: 6,
  },
  cropLabel: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
  },
  stepperBlock: {
    gap: 10,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  stepBtn: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    fontFamily: FONTS.displayExtraBold,
    fontSize: 22,
    fontVariant: ['tabular-nums'],
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  monthChip: {
    width: '23%',
    minHeight: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
  },
  numericBlock: {
    gap: 10,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chatInput: {
    flex: 1,
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontFamily: FONTS.bodyRegular,
    fontSize: 15,
  },
  micBtn: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  purposeWrap: {
    gap: 8,
  },
  evalWrap: {
    marginTop: 4,
  },
});
