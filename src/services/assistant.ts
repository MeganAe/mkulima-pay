import { Platform } from 'react-native';
import { Language } from '../types';

export interface AssistantTurnRequest {
  language: Language;
  stepIndex: number;
  questionKey: string;
  userAnswer: string;
  farmerName?: string;
  collectedContext: Record<string, string | number | undefined>;
}

export interface AssistantTurnResponse {
  reply: string;
  isAutoFallback: boolean;
}

function getApiEndpoint(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (Platform.OS === 'web') {
    return '/api/assistant';
  }
  if (configured && configured.trim().length > 0) {
    return `${configured.replace(/\/$/, '')}/api/assistant`;
  }
  return 'http://localhost:3000/api/assistant';
}

function buildScriptedFallback(req: AssistantTurnRequest): string {
  const { language, stepIndex, userAnswer } = req;
  if (language === 'sw') {
    if (stepIndex >= 7) {
      return `Asante (${userAnswer}). Taarifa zako zote zimekamilika, unaweza sasa kukokotoa ofa yako ya mkopo.`;
    }
    return `Asante, tumehifadhi jibu lako (${userAnswer}). Tuendelee na hatua inayofuata.`;
  }

  if (stepIndex >= 7) {
    return `Parfait (${userAnswer}). Toutes vos informations sont réunies, vous pouvez lancer l’évaluation de votre offre.`;
  }
  return `Bien noté (${userAnswer}). Passons à la question suivante pour affiner votre calendrier.`;
}

export async function requestCreditAssistantReply(
  payload: AssistantTurnRequest
): Promise<AssistantTurnResponse> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);

    const response = await fetch(getApiEndpoint(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    clearTimeout(timer);

    if (!response.ok) {
      const errData = (await response.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error ?? `HTTP ${response.status}`);
    }

    const data = (await response.json()) as { reply?: string };
    if (!data.reply) {
      throw new Error('Réponse vide du serveur assistant.');
    }

    return {
      reply: data.reply,
      isAutoFallback: false,
    };
  } catch (err: unknown) {
    console.error('Credit assistant fallback triggered:', err);
    return {
      reply: buildScriptedFallback(payload),
      isAutoFallback: true,
    };
  }
}
