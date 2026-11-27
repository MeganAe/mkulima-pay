# Mkulima Pay

Plateforme mobile d’identité numérique locale et de microcrédit agricole pour les agriculteurs de la République Démocratique du Congo (RDC), développée avec **Expo (React Native + TypeScript strict)** et **Material Design 3 Expressive**.

---

## 1. Lancement rapide avec Expo Go

### Prérequis
- Node.js 20+
- Application **Expo Go** installée sur Android ou iOS

### Étapes
1. Installer les dépendances :
   ```bash
   npm install
   ```
2. Configurer les variables d’environnement (copier `.env.example` vers `.env`) :
   - `GEMINI_API_KEY` : clé serveur pour l’assistant crédit (`server.ts`, optionnel — l’application bascule automatiquement sur les réponses scriptées si absente).
   - `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` : pré-configuré depuis `firebase-applet-config.json` (projet `elite-nuance-453318-v2`).
   - `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` et `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` : à créer dans Google Cloud Console (`elite-nuance-453318-v2` > Identifiants > ID client OAuth 2.0) avec l’identifiant `cd.mkulimapay.app` et votre empreinte SHA-1 Android (sinon le mode démonstration invité reste utilisable sans configuration).
   - `EXPO_PUBLIC_API_URL` : URL du serveur backend Express (par défaut `http://localhost:3000`).
3. Démarrer Expo pour mobile :
   ```bash
   npx expo start
   ```
4. **Scanner le QR code** affiché dans le terminal avec **Expo Go** (Android : onglet *Scan QR Code* dans Expo Go ; iOS : appareil photo natif puis ouvrir dans Expo Go).

### Aperçu Web & Serveur Backend
```bash
npm run dev
```
Lance le serveur Express (`server.ts`) sur le port `3000` avec l’endpoint `/api/assistant` (`@google/genai`) et l’aperçu Expo Web.

---

## 2. Où brancher l’API Halisi et la détection faciale native

### Service Halisi (`src/services/halisi.ts`)
- Interface : `HalisiService` (`enrollUser`, `verifyFace`, `submitCreditRequest`)
- Implémentation simulée actuelle : `MockHalisiService`
- Point de remplacement unique :
  ```ts
  // TODO: remplacer par HalisiApiService quand l'API Halisi est disponible
  export function provideHalisiService(): HalisiService {
    return new MockHalisiService();
  }
  ```
  Il suffit de créer `HalisiApiService implements HalisiService` et de le retourner depuis `provideHalisiService()`.

### Analyse faciale / Liveness (`src/services/faceAnalyzer.ts`)
- Implémentation compatible Expo Go : `MockFaceAnalyzer`
- Implémentation native préparée pour un build `expo-dev-client` : `MlKitFaceAnalyzer` (commentée et isolée)
- Point de bascule unique : `provideFaceAnalyzer()`.

---

## 3. Confidentialité des données
- Le **selfie de référence** reste strictement enregistré localement sur l’appareil (`expo-file-system` / `AsyncStorage`), jamais envoyé à Firestore.
- **Firestore** stocke uniquement les métadonnées non biométriques (`identityStatus`, `hasSelfie`, demandes de crédit et remboursements), protégées par `firestore.rules`.
- Le bouton **Supprimer mes données** dans *Profil* efface les données locales (selfie, cache, jetons sécurisés) et les métadonnées associées.
