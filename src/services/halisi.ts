import {
  CreditRequestRecord,
  CreditSubmissionInput,
  EnrollmentPayload,
  FaceVerificationResult,
  HalisiDemoMode,
  HarvestScheduleItem,
  Language,
  RiskLevel,
} from '../types';
import { provideFaceAnalyzer } from './faceAnalyzer';

export interface HalisiService {
  enrollUser(payload: EnrollmentPayload): Promise<{ enrollmentId: string; status: 'pending' }>;
  verifyFace(
    capturedImageUri: string,
    referenceSelfieUri: string | null,
    demoMode: HalisiDemoMode,
    language: Language
  ): Promise<FaceVerificationResult>;
  submitCreditRequest(
    uid: string,
    input: CreditSubmissionInput,
    demoMode: HalisiDemoMode
  ): Promise<CreditRequestRecord>;
}

const MONTHS_FR = [
  'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin',
  'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc',
];

const MONTHS_SW = [
  'Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun',
  'Jul', 'Ago', 'Sep', 'Okt', 'Nov', 'Des',
];

function delay(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function buildHarvestSchedule(
  amountUsd: number,
  durationMonths: number,
  harvestMonth: number,
  language: Language
): { monthlyInstallmentUsd: number; schedule: HarvestScheduleItem[] } {
  const monthNames = language === 'sw' ? MONTHS_SW : MONTHS_FR;
  const currentMonth = new Date().getMonth() + 1;
  const totalWithFee = Math.round(amountUsd * (1 + 0.015 * durationMonths));
  const baseInstallment = Math.round((totalWithFee / durationMonths) * 100) / 100;

  const schedule: HarvestScheduleItem[] = [];
  for (let i = 1; i <= durationMonths; i += 1) {
    const monthIndex = ((currentMonth - 1 + i) % 12) + 1;
    const isHarvestPeak = monthIndex === harvestMonth;
    // Align slightly higher payment on harvest month and lighter before harvest
    const weight = isHarvestPeak ? 1.35 : durationMonths > 2 ? 0.92 : 1;
    const amount = Math.round(baseInstallment * weight * 100) / 100;
    schedule.push({
      installmentNumber: i,
      monthIndex,
      monthLabel: monthNames[monthIndex - 1],
      amountUsd: amount,
      isHarvestPeak,
    });
  }

  return {
    monthlyInstallmentUsd: baseInstallment,
    schedule,
  };
}

// TODO: remplacer par HalisiApiService quand l'API Halisi est disponible
export class MockHalisiService implements HalisiService {
  async enrollUser(_payload: EnrollmentPayload): Promise<{ enrollmentId: string; status: 'pending' }> {
    await delay(1100);
    return {
      enrollmentId: `halisi_enr_${Date.now()}`,
      status: 'pending',
    };
  }

  async verifyFace(
    capturedImageUri: string,
    referenceSelfieUri: string | null,
    demoMode: HalisiDemoMode,
    language: Language
  ): Promise<FaceVerificationResult> {
    const waitTime = demoMode === 'LENT' ? 2400 : 1400;
    await delay(waitTime);

    if (demoMode === 'ECHEC_RESEAU') {
      throw new Error(
        language === 'sw'
          ? 'Mtandao haupatikani kwa huduma ya Halisi.'
          : 'Connexion au service Halisi interrompue.'
      );
    }

    if (!referenceSelfieUri) {
      return {
        success: false,
        score: 0,
        livenessConfirmed: false,
        message:
          language === 'sw'
            ? 'Picha ya usajili haipatikani kwenye kifaa.'
            : 'Aucun selfie de référence enregistré sur cet appareil.',
        tips: [
          language === 'sw'
            ? 'Kamilisha usajili wako kwanza.'
            : 'Enregistrez d’abord votre selfie dans l’inscription.',
        ],
      };
    }

    const analyzer = provideFaceAnalyzer();
    const analysis = await analyzer.analyzeFrame(capturedImageUri, language);

    if (!analysis.hasFace || analysis.faceCount !== 1) {
      return {
        success: false,
        score: 0,
        livenessConfirmed: false,
        message:
          analysis.faceCount > 1
            ? language === 'sw'
              ? 'Nyuso nyingi zimeonekana. Baki peke yako mbele ya kamera.'
              : 'Plusieurs visages détectés. Restez seul devant la caméra.'
            : language === 'sw'
            ? 'Hakuna uso ulioonekana wazi.'
            : 'Aucun visage détecté clairement.',
        tips: [
          language === 'sw'
            ? 'Weka uso wako katikati ya duara.'
            : 'Centrez votre visage dans le cadre ovale.',
          language === 'sw'
            ? 'Hakikisha kuna mwanga wa kutosha.'
            : 'Placez-vous face à une source de lumière.',
        ],
      };
    }

    if (demoMode === 'ECHEC_VISAGE' || !analysis.livenessPassed) {
      return {
        success: false,
        score: 48,
        livenessConfirmed: false,
        message:
          language === 'sw'
            ? 'Ulinganisho haujakamilika. Tafadhali jaribu tena.'
            : 'La vivacité ou la correspondance n’a pas pu être confirmée.',
        tips: [
          language === 'sw'
            ? 'Tazama moja kwa moja kamera na upepesi macho.'
            : 'Regardez droit vers l’objectif et clignez naturellement des yeux.',
          language === 'sw'
            ? 'Epuka mwanga mkali nyuma yako.'
            : 'Évitez le contre-jour derrière votre tête.',
          language === 'sw'
            ? 'Ondoa miwani ya jua au kofia.'
            : 'Retirez lunettes teintées ou chapeau.',
        ],
      };
    }

    const score = Math.min(98, Math.max(82, analysis.sharpnessScore));
    return {
      success: true,
      score,
      livenessConfirmed: true,
      message:
        language === 'sw'
          ? 'Uso umethibitishwa na uhai umethibitishwa.'
          : 'Visage vérifié et vivacité confirmée.',
    };
  }

  async submitCreditRequest(
    uid: string,
    input: CreditSubmissionInput,
    demoMode: HalisiDemoMode
  ): Promise<CreditRequestRecord> {
    const waitTime = demoMode === 'LENT' ? 2200 : 1300;
    await delay(waitTime);

    if (demoMode === 'ECHEC_RESEAU') {
      throw new Error(
        input.language === 'sw'
          ? 'Hitilafu ya mtandao wakati wa kutuma ombi.'
          : 'Impossible de joindre le service d’évaluation Halisi.'
      );
    }

    const { crop, areaHa, harvestMonth, experienceYears, monthlyIncomeUsd, amountUsd, durationMonths, purpose, language } =
      input;

    // Rule-based agricultural scoring
    let score = 62;
    const reasons: string[] = [];
    const advice: string[] = [];

    const totalExpectedIncome = Math.max(1, monthlyIncomeUsd * durationMonths);
    const debtRatio = amountUsd / totalExpectedIncome;

    if (debtRatio <= 0.45) {
      score += 18;
      reasons.push(
        language === 'sw'
          ? 'Uwiano mzuri kati ya kiasi cha mkopo na kipato cha mwezi.'
          : 'Ratio montant sur revenu bien équilibré pour la durée choisie.'
      );
    } else if (debtRatio <= 0.8) {
      score += 6;
      reasons.push(
        language === 'sw'
          ? 'Kiasi cha mkopo kinafaa lakini kinahitaji nidhamu ya mauzo.'
          : 'Montant soutenable avec un suivi rigoureux des ventes de récolte.'
      );
    } else {
      score -= 18;
      reasons.push(
        language === 'sw'
          ? 'Kiasi kilichoombwa ni kikubwa ikilinganishwa na kipato cha sasa.'
          : 'Montant demandé élevé par rapport au revenu mensuel déclaré.'
      );
      advice.push(
        language === 'sw'
          ? 'Punguza kiasi au ongeza muda wa malipo ili kupunguza shinikizo.'
          : 'Réduisez légèrement le montant ou allongez la durée pour alléger chaque échéance.'
      );
    }

    if (experienceYears >= 3) {
      score += 10;
      reasons.push(
        language === 'sw'
          ? `Uzoefu thabiti wa kilimo wa miaka ${experienceYears}.`
          : `Expérience agricole confirmée (${experienceYears} ans de pratique).`
      );
    } else {
      score += 2;
      reasons.push(
        language === 'sw'
          ? 'Uzoefu wa awali: anza na kiwango cha wastani.'
          : 'Expérience récente : privilégier un palier progressif.'
      );
    }

    if (crop === 'coffee' || crop === 'maize' || crop === 'cassava' || crop === 'beans') {
      score += 8;
      reasons.push(
        language === 'sw'
          ? 'Zao lina soko imara katika majimbo ya DRC.'
          : 'Culture à forte demande locale facilitant l’écoulement après récolte.'
      );
    } else {
      score += 4;
      reasons.push(
        language === 'sw'
          ? 'Zao linafaa kwa mzunguko wa msimu.'
          : 'Culture saisonnière compatible avec un échéancier progressif.'
      );
    }

    if (areaHa >= 1.5) {
      score += 5;
    }

    if (purpose === 'seeds' || purpose === 'fertilizer') {
      advice.push(
        language === 'sw'
          ? 'Nunua mbegu bora mapema kabla ya mvua kuanza.'
          : 'Sécurisez vos semences ou engrais avant le début effectif des pluies.'
      );
    } else {
      advice.push(
        language === 'sw'
          ? 'Hifadhi sehemu ya mavuno ili kuuza wakati bei imepanda.'
          : 'Échelonnez la vente après récolte pour obtenir un meilleur prix au marché.'
      );
    }

    advice.push(
      language === 'sw'
        ? 'Weka akiba ya 15% ya mauzo ya mavuno kwa malipo ya mwisho.'
        : 'Mettez de côté 15 % des ventes dès la récolte pour couvrir l’échéance principale.'
    );

    const clampedScore = Math.max(25, Math.min(96, Math.round(score)));
    const riskLevel: RiskLevel =
      clampedScore >= 72 ? 'LOW' : clampedScore >= 50 ? 'MEDIUM' : 'HIGH';

    const { monthlyInstallmentUsd, schedule } = buildHarvestSchedule(
      amountUsd,
      durationMonths,
      harvestMonth,
      language
    );

    const now = new Date().toISOString();
    return {
      id: `req_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      uid,
      crop,
      areaHa,
      harvestMonth,
      experienceYears,
      monthlyIncomeUsd,
      amountUsd,
      durationMonths,
      purpose,
      riskScore: clampedScore,
      riskLevel,
      monthlyInstallmentUsd,
      schedule,
      status: riskLevel === 'HIGH' && debtRatio > 1.1 ? 'rejected' : 'pending',
      paidAmountUsd: 0,
      reasons: reasons.slice(0, 4),
      advice: advice.slice(0, 3),
      synced: false,
      createdAt: now,
      updatedAt: now,
    };
  }
}

export function provideHalisiService(): HalisiService {
  return new MockHalisiService();
}
