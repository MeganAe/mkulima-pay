import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { FONTS, useAppTheme } from '../src/theme/tokens';
import { useAppStore } from '../src/store/useAppStore';
import { useT, formatTpl } from '../src/i18n';
import { ScreenWrapper } from '../src/components/ScreenWrapper';
import { WavyProgress } from '../src/components/WavyProgress';
import { M3Button } from '../src/components/M3Button';
import { M3Card } from '../src/components/M3Card';
import { SegmentedButtonGroup } from '../src/components/SegmentedButtonGroup';
import { Gender, IdDocType } from '../src/types';

const DRC_PROVINCES = [
  'Nord-Kivu',
  'Sud-Kivu',
  'Ituri',
  'Kongo-Central',
  'Haut-Katanga',
  'Lualaba',
  'Tshopo',
  'Kasaï',
  'Kinshasa',
  'Tanganyika',
] as const;

const enrollmentSchema = z.object({
  lastName: z.string().trim().min(2),
  postName: z.string().trim().min(2),
  firstName: z.string().trim().min(2),
  birthDate: z.string().regex(/^\d{2}\/\d{2}\/\d{4}$/),
  gender: z.enum(['M', 'F']),
  phone: z.string().regex(/^\+243\d{9}$/),
  province: z.string().min(2),
  idDocType: z.enum(['voter_card', 'passport', 'driver_license', 'attestation']),
  idDocNumber: z.string().trim().min(4),
});

type EnrollmentFormValues = z.infer<typeof enrollmentSchema>;

export default function EnrollmentScreen() {
  const router = useRouter();
  const { colors, scale } = useAppTheme();
  const { t } = useT();

  const profile = useAppStore((s) => s.profile);
  const localSelfieUri = useAppStore((s) => s.localSelfieUri);
  const completeEnrollment = useAppStore((s) => s.completeEnrollment);
  const showToast = useAppStore((s) => s.showToast);

  const [step, setStep] = useState(1);
  const [selfieUri, setSelfieUri] = useState<string | null>(localSelfieUri);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);

  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const {
    control,
    trigger,
    getValues,
    formState: { errors },
  } = useForm<EnrollmentFormValues>({
    resolver: zodResolver(enrollmentSchema),
    mode: 'onChange',
    defaultValues: {
      lastName: profile?.lastName ?? '',
      postName: profile?.postName ?? '',
      firstName: profile?.firstName ?? '',
      birthDate: profile?.birthDate ?? '',
      gender: profile?.gender ?? 'M',
      phone: profile?.phone ?? '+243',
      province: profile?.province ?? 'Nord-Kivu',
      idDocType: profile?.idDocType ?? 'voter_card',
      idDocNumber: profile?.idDocNumber ?? '',
    },
  });

  const handleNextStep = async () => {
    if (step === 1) {
      const ok = await trigger([
        'lastName',
        'postName',
        'firstName',
        'birthDate',
        'gender',
        'phone',
        'province',
      ]);
      if (ok) setStep(2);
      return;
    }
    if (step === 2) {
      const ok = await trigger(['idDocType', 'idDocNumber']);
      if (ok) setStep(3);
      return;
    }
    if (step === 3 && selfieUri) {
      setStep(4);
    }
  };

  const handleCaptureSelfie = async () => {
    if (!cameraRef.current) return;
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.75 });
      if (photo?.uri) {
        setSelfieUri(photo.uri);
      }
    } catch (err: unknown) {
      console.error('Capture selfie error:', err);
      showToast({ message: t.common.errorGeneric, type: 'error' });
    }
  };

  const handlePickPhoto = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.75,
      });
      if (!res.canceled && res.assets[0]?.uri) {
        setSelfieUri(res.assets[0].uri);
      }
    } catch (err: unknown) {
      console.error('Image picker error:', err);
      showToast({ message: t.common.errorGeneric, type: 'error' });
    }
  };

  const handleSubmitAll = async () => {
    if (!selfieUri) return;
    setSubmitting(true);
    try {
      const vals = getValues();
      await completeEnrollment({
        ...vals,
        selfieUri,
      });
      setCompleted(true);
    } catch (err: unknown) {
      console.error('Enrollment submission failed:', err);
      showToast({
        message: t.common.errorGeneric,
        type: 'error',
        onRetry: () => void handleSubmitAll(),
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (completed) {
    return (
      <ScreenWrapper>
        <View style={styles.successCenter}>
          <MaterialCommunityIcons
            name="check-decagram-outline"
            size={64}
            color={colors.primary}
          />
          <Text
            style={[
              styles.successTitle,
              { color: colors.text, fontSize: Math.round(26 * scale) },
            ]}
          >
            {t.enrollment.successTitle}
          </Text>
          <Text
            style={[
              styles.successBody,
              { color: colors.textSecondary, fontSize: Math.round(15 * scale) },
            ]}
          >
            {t.enrollment.successBody}
          </Text>
          <View style={styles.successActions}>
            <M3Button
              label={t.enrollment.verifyNowButton}
              onPress={() => router.replace('/verify')}
            />
            <M3Button
              label={t.tabs.home}
              variant="outline"
              onPress={() => router.replace('/(tabs)')}
            />
          </View>
        </View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper
      headerTitle={t.enrollment.title}
      headerSubtitle={formatTpl(t.enrollment.stepOf, { current: step })}
      onBackPress={() => (step > 1 ? setStep(step - 1) : router.back())}
    >
      <WavyProgress progress={step / 4} />

      {step === 1 && (
        <M3Card shape="standard">
          <Text style={[styles.stepHeading, { color: colors.text, fontSize: Math.round(18 * scale) }]}>
            {t.enrollment.step1Title}
          </Text>

          <FieldInput
            control={control}
            name="lastName"
            label={t.enrollment.lastName}
            error={errors.lastName ? t.enrollment.validationRequired : undefined}
          />
          <FieldInput
            control={control}
            name="postName"
            label={t.enrollment.postName}
            error={errors.postName ? t.enrollment.validationRequired : undefined}
          />
          <FieldInput
            control={control}
            name="firstName"
            label={t.enrollment.firstName}
            error={errors.firstName ? t.enrollment.validationRequired : undefined}
          />
          <FieldInput
            control={control}
            name="birthDate"
            label={t.enrollment.birthDate}
            placeholder="14/05/1990"
            error={errors.birthDate ? t.enrollment.validationDate : undefined}
          />

          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
            {t.enrollment.gender}
          </Text>
          <Controller
            control={control}
            name="gender"
            render={({ field: { value, onChange } }) => (
              <SegmentedButtonGroup<Gender>
                value={value}
                onChange={onChange}
                options={[
                  { value: 'M', label: t.enrollment.genderM },
                  { value: 'F', label: t.enrollment.genderF },
                ]}
              />
            )}
          />

          <FieldInput
            control={control}
            name="phone"
            label={t.enrollment.phone}
            placeholder="+243990000000"
            keyboardType="phone-pad"
            error={errors.phone ? t.enrollment.validationPhone : undefined}
          />

          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
            {t.enrollment.province}
          </Text>
          <Controller
            control={control}
            name="province"
            render={({ field: { value, onChange } }) => (
              <SegmentedButtonGroup<string>
                value={value}
                onChange={onChange}
                wrap
                options={DRC_PROVINCES.map((p) => ({ value: p, label: p }))}
              />
            )}
          />

          <View style={styles.stepFooter}>
            <M3Button label={t.common.next} onPress={() => void handleNextStep()} />
          </View>
        </M3Card>
      )}

      {step === 2 && (
        <M3Card shape="standard">
          <Text style={[styles.stepHeading, { color: colors.text, fontSize: Math.round(18 * scale) }]}>
            {t.enrollment.step2Title}
          </Text>

          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
            {t.enrollment.idDocType}
          </Text>
          <Controller
            control={control}
            name="idDocType"
            render={({ field: { value, onChange } }) => (
              <SegmentedButtonGroup<IdDocType>
                value={value}
                onChange={onChange}
                wrap
                options={[
                  { value: 'voter_card', label: t.enrollment.docVoterCard },
                  { value: 'passport', label: t.enrollment.docPassport },
                  { value: 'driver_license', label: t.enrollment.docLicense },
                  { value: 'attestation', label: t.enrollment.docAttestation },
                ]}
              />
            )}
          />

          <FieldInput
            control={control}
            name="idDocNumber"
            label={t.enrollment.idDocNumber}
            placeholder="CD-30948102"
            error={errors.idDocNumber ? t.enrollment.validationRequired : undefined}
          />

          <View style={styles.stepFooter}>
            <M3Button label={t.common.next} onPress={() => void handleNextStep()} />
          </View>
        </M3Card>
      )}

      {step === 3 && (
        <M3Card shape="leaf">
          <Text style={[styles.stepHeading, { color: colors.text, fontSize: Math.round(18 * scale) }]}>
            {t.enrollment.step3Title}
          </Text>
          <Text style={[styles.selfieGuideText, { color: colors.textSecondary }]}>
            {t.enrollment.selfieInstruction}
          </Text>

          <View style={styles.cameraArea}>
            {selfieUri ? (
              <View style={styles.ovalFrame}>
                <Image source={{ uri: selfieUri }} style={styles.previewImg} contentFit="cover" />
              </View>
            ) : permission?.granted ? (
              <View style={styles.ovalFrame}>
                <CameraView
                  ref={cameraRef}
                  style={styles.cameraView}
                  facing="front"
                />
              </View>
            ) : (
              <View style={[styles.ovalFrame, { backgroundColor: colors.cardSecondary, borderColor: colors.border }]}>
                <MaterialCommunityIcons name="camera-off-outline" size={38} color={colors.textSecondary} />
                <Text style={[styles.deniedText, { color: colors.textSecondary }]}>
                  {t.enrollment.cameraDenied}
                </Text>
                {Platform.OS !== 'web' && (
                  <M3Button
                    label={t.common.retry}
                    variant="tonal"
                    onPress={() => void requestPermission()}
                  />
                )}
              </View>
            )}
          </View>

          <View style={styles.cameraActions}>
            {selfieUri ? (
              <M3Button
                label={t.enrollment.retakeSelfie}
                variant="outline"
                onPress={() => setSelfieUri(null)}
              />
            ) : (
              permission?.granted && (
                <M3Button
                  label={t.enrollment.captureSelfie}
                  onPress={() => void handleCaptureSelfie()}
                />
              )
            )}

            <M3Button
              label={t.enrollment.importPhoto}
              variant="tonal"
              onPress={() => void handlePickPhoto()}
            />

            <M3Button
              label={t.common.next}
              disabled={!selfieUri}
              onPress={() => void handleNextStep()}
            />
          </View>
        </M3Card>
      )}

      {step === 4 && (
        <M3Card shape="standard">
          <Text style={[styles.stepHeading, { color: colors.text, fontSize: Math.round(18 * scale) }]}>
            {t.enrollment.step4Title}
          </Text>

          {selfieUri && (
            <View style={styles.summaryAvatarWrap}>
              <Image source={{ uri: selfieUri }} style={styles.summaryAvatar} contentFit="cover" />
            </View>
          )}

          <SummaryRow label={t.enrollment.lastName} value={getValues('lastName')} />
          <SummaryRow label={t.enrollment.postName} value={getValues('postName')} />
          <SummaryRow label={t.enrollment.firstName} value={getValues('firstName')} />
          <SummaryRow label={t.enrollment.birthDate} value={getValues('birthDate')} />
          <SummaryRow label={t.enrollment.phone} value={getValues('phone')} />
          <SummaryRow label={t.enrollment.province} value={getValues('province')} />
          <SummaryRow label={t.enrollment.idDocNumber} value={getValues('idDocNumber')} />

          <View style={styles.stepFooter}>
            <M3Button
              label={t.enrollment.submitEnrollment}
              loading={submitting}
              onPress={() => void handleSubmitAll()}
            />
          </View>
        </M3Card>
      )}
    </ScreenWrapper>
  );
}

function FieldInput({
  control,
  name,
  label,
  placeholder,
  keyboardType,
  error,
}: {
  control: ReturnType<typeof useForm<EnrollmentFormValues>>['control'];
  name: keyof EnrollmentFormValues;
  label: string;
  placeholder?: string;
  keyboardType?: 'default' | 'phone-pad';
  error?: string;
}) {
  const { colors, scale } = useAppTheme();

  return (
    <View style={styles.fieldBlock}>
      <Text style={[styles.fieldLabel, { color: colors.textSecondary, fontSize: Math.round(13 * scale) }]}>
        {label}
      </Text>
      <Controller
        control={control}
        name={name}
        render={({ field: { value, onChange, onBlur } }) => (
          <TextInput
            value={String(value)}
            onChangeText={onChange}
            onBlur={onBlur}
            placeholder={placeholder}
            placeholderTextColor={colors.textDisabled}
            keyboardType={keyboardType ?? 'default'}
            accessibilityLabel={label}
            style={[
              styles.input,
              {
                backgroundColor: colors.backgroundSecondary,
                borderColor: error ? colors.error : colors.border,
                color: colors.text,
                fontSize: Math.round(15 * scale),
              },
            ]}
          />
        )}
      />
      {error && (
        <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
      )}
    </View>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  const { colors, scale } = useAppTheme();
  return (
    <View style={[styles.summaryRow, { borderBottomColor: colors.borderSubtle }]}>
      <Text style={[styles.summaryLabel, { color: colors.textSecondary, fontSize: Math.round(13 * scale) }]}>
        {label}
      </Text>
      <Text style={[styles.summaryVal, { color: colors.text, fontSize: Math.round(14.5 * scale) }]}>
        {value}
      </Text>
    </View>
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
  headerTitles: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: FONTS.displayBold,
  },
  headerSub: {
    fontFamily: FONTS.bodyMedium,
  },
  stepHeading: {
    fontFamily: FONTS.displayBold,
    marginBottom: 12,
  },
  fieldBlock: {
    gap: 6,
    marginBottom: 12,
  },
  fieldLabel: {
    fontFamily: FONTS.bodyMedium,
    marginTop: 4,
    marginBottom: 4,
  },
  input: {
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontFamily: FONTS.bodyRegular,
  },
  errorText: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 12,
  },
  stepFooter: {
    marginTop: 18,
  },
  selfieGuideText: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 14,
  },
  cameraArea: {
    alignItems: 'center',
    marginVertical: 8,
  },
  ovalFrame: {
    width: 230,
    height: 290,
    borderRadius: 145,
    borderWidth: 3,
    borderColor: '#16C94A',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 16,
  },
  cameraView: {
    width: '100%',
    height: '100%',
  },
  previewImg: {
    width: '100%',
    height: '100%',
  },
  deniedText: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 13,
    textAlign: 'center',
  },
  cameraActions: {
    gap: 10,
    marginTop: 16,
  },
  summaryAvatarWrap: {
    alignItems: 'center',
    marginBottom: 14,
  },
  summaryAvatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 2,
    borderColor: '#16C94A',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  summaryLabel: {
    fontFamily: FONTS.bodyRegular,
  },
  summaryVal: {
    fontFamily: FONTS.bodySemiBold,
  },
  successCenter: {
    paddingVertical: 48,
    alignItems: 'center',
    gap: 14,
  },
  successTitle: {
    fontFamily: FONTS.displayExtraBold,
    textAlign: 'center',
  },
  successBody: {
    fontFamily: FONTS.bodyRegular,
    textAlign: 'center',
    lineHeight: 22,
  },
  successActions: {
    width: '100%',
    gap: 10,
    marginTop: 16,
  },
});
