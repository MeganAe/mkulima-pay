export type Language = 'fr' | 'sw';

export type ThemeMode = 'auto' | 'light' | 'dark';

export type IdentityStatus = 'unverified' | 'pending' | 'verified';

export type Gender = 'M' | 'F';

export type IdDocType = 'voter_card' | 'passport' | 'driver_license' | 'attestation';

export type CropType = 'maize' | 'cassava' | 'beans' | 'rice' | 'coffee' | 'banana' | 'other';

export type CreditPurpose = 'seeds' | 'tools' | 'fertilizer' | 'storage';

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export type CreditStatus = 'pending' | 'accepted' | 'repaying' | 'completed' | 'rejected';

export type HalisiDemoMode = 'NORMAL' | 'ECHEC_VISAGE' | 'ECHEC_RESEAU' | 'LENT';

export interface AuthUser {
  uid: string;
  displayName: string;
  email: string;
  photoUrl?: string;
  isDemo: boolean;
}

export interface FarmerProfile {
  uid: string;
  displayName: string;
  email: string;
  identityStatus: IdentityStatus;
  hasSelfie: boolean;
  lastName?: string;
  postName?: string;
  firstName?: string;
  birthDate?: string;
  gender?: Gender;
  phone?: string;
  province?: string;
  idDocType?: IdDocType;
  idDocNumber?: string;
  faceVerifiedAt?: string;
  verificationScore?: number;
  createdAt: string;
  updatedAt: string;
}

export interface EnrollmentPayload {
  lastName: string;
  postName: string;
  firstName: string;
  birthDate: string;
  gender: Gender;
  phone: string;
  province: string;
  idDocType: IdDocType;
  idDocNumber: string;
  selfieUri: string;
}

export interface FaceAnalysisResult {
  hasFace: boolean;
  faceCount: number;
  livenessPassed: boolean;
  sharpnessScore: number;
  reason?: string;
}

export interface FaceVerificationResult {
  success: boolean;
  score: number;
  livenessConfirmed: boolean;
  message: string;
  tips?: string[];
}

export interface CreditDraft {
  crop?: CropType;
  areaHa?: number;
  harvestMonth?: number;
  experienceYears?: number;
  monthlyIncomeUsd?: number;
  amountUsd?: number;
  durationMonths?: number;
  purpose?: CreditPurpose;
}

export interface CreditSubmissionInput {
  crop: CropType;
  areaHa: number;
  harvestMonth: number;
  experienceYears: number;
  monthlyIncomeUsd: number;
  amountUsd: number;
  durationMonths: number;
  purpose: CreditPurpose;
  language: Language;
}

export interface QueuedCreditRequest extends CreditSubmissionInput {
  queueId: string;
  queuedAt: string;
  attempts: number;
  lastError?: string;
}

export interface HarvestScheduleItem {
  installmentNumber: number;
  monthIndex: number;
  monthLabel: string;
  amountUsd: number;
  isHarvestPeak: boolean;
}

export interface CreditRequestRecord {
  id: string;
  uid: string;
  crop: CropType;
  areaHa: number;
  harvestMonth: number;
  experienceYears: number;
  monthlyIncomeUsd: number;
  amountUsd: number;
  durationMonths: number;
  purpose: CreditPurpose;
  riskScore: number;
  riskLevel: RiskLevel;
  monthlyInstallmentUsd: number;
  schedule: HarvestScheduleItem[];
  status: CreditStatus;
  paidAmountUsd: number;
  reasons: string[];
  advice: string[];
  synced: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RepaymentRecord {
  id: string;
  uid: string;
  creditId: string;
  amountUsd: number;
  note: string;
  synced: boolean;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  isAutoFallback?: boolean;
  stepIndex?: number;
  createdAt: string;
}
