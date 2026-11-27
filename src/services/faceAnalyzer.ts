import { FaceAnalysisResult, Language } from '../types';

export interface FaceAnalyzer {
  analyzeFrame(imageUri: string, language: Language): Promise<FaceAnalysisResult>;
}

/**
 * Implémentation compatible Expo Go (et Web) sans code natif personnalisé.
 * Contrôle la présence d'une image nette et simule la détection de vivacité (clignement des yeux).
 */
export class MockFaceAnalyzer implements FaceAnalyzer {
  async analyzeFrame(imageUri: string, language: Language): Promise<FaceAnalysisResult> {
    await new Promise<void>((resolve) => setTimeout(resolve, 750));

    if (!imageUri || imageUri.trim().length < 6) {
      return {
        hasFace: false,
        faceCount: 0,
        livenessPassed: false,
        sharpnessScore: 0,
        reason:
          language === 'sw'
            ? 'Hakuna picha iliyopigwa. Tafadhali jaribu tena.'
            : 'Aucune image détectée. Reprenez votre photo.',
      };
    }

    // Simule un contrôle de netteté et de présence d'un seul visage centré
    const sharpnessScore = 88 + (imageUri.length % 10);
    return {
      hasFace: true,
      faceCount: 1,
      livenessPassed: true,
      sharpnessScore,
    };
  }
}

/**
 * Implémentation native ML Kit isolée pour un futur build de développement (expo-dev-client).
 * Décommenter et installer @react-native-ml-kit/face-detection lors du passage hors Expo Go.
 *
 * export class MlKitFaceAnalyzer implements FaceAnalyzer {
 *   async analyzeFrame(imageUri: string, language: Language): Promise<FaceAnalysisResult> {
 *     // const faces = await FaceDetection.detect(imageUri, {
 *     //   landmarkMode: 'all',
 *     //   classificationMode: 'all',
 *     // });
 *     // if (faces.length === 0) return { hasFace: false, faceCount: 0, livenessPassed: false, sharpnessScore: 0 };
 *     // if (faces.length > 1) return { hasFace: true, faceCount: faces.length, livenessPassed: false, sharpnessScore: 0 };
 *     // const face = faces[0];
 *     // const blinkDetected =
 *     //   (face.leftEyeOpenProbability ?? 1) < 0.35 || (face.rightEyeOpenProbability ?? 1) < 0.35;
 *     // return { hasFace: true, faceCount: 1, livenessPassed: blinkDetected, sharpnessScore: 94 };
 *     throw new Error('MlKitFaceAnalyzer requiert un build de développement personnalisé.');
 *   }
 * }
 */

export function provideFaceAnalyzer(): FaceAnalyzer {
  return new MockFaceAnalyzer();
}
