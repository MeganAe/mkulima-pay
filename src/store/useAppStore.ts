import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { signOut as firebaseSignOut } from 'firebase/auth';
import {
  AuthUser,
  CreditDraft,
  CreditRequestRecord,
  CreditSubmissionInput,
  EnrollmentPayload,
  FarmerProfile,
  HalisiDemoMode,
  Language,
  QueuedCreditRequest,
  RepaymentRecord,
  ThemeMode,
} from '../types';
import {
  deleteLocalSelfie,
  deleteSecureToken,
  getLocalSelfie,
  saveLocalSelfie,
  saveSecureToken,
} from '../utils/storage';
import { provideHalisiService } from '../services/halisi';
import {
  deleteAllUserFirestoreMetadata,
  fetchFarmerMetadataFromFirestore,
  getFirebaseServices,
  syncCreditRequestToFirestore,
  syncFarmerMetadataToFirestore,
  syncRepaymentToFirestore,
} from '../services/firebase';

const STORAGE_KEYS = {
  PREFS: 'mkulima_prefs_v1',
  USER: 'mkulima_user_v1',
  PROFILE: 'mkulima_profile_v1',
  CREDITS: 'mkulima_credits_v1',
  REPAYMENTS: 'mkulima_repayments_v1',
  QUEUE: 'mkulima_offline_queue_v1',
} as const;

interface PersistedPrefs {
  language: Language;
  themeMode: ThemeMode;
  largeText: boolean;
  notificationsEnabled: boolean;
  offlineModeSimulated: boolean;
  demoMode: HalisiDemoMode;
  onboardingCompleted: boolean;
  consentAccepted: boolean;
}

interface ToastState {
  message: string;
  type: 'info' | 'error' | 'success';
  onRetry?: () => void;
}

interface AppState extends PersistedPrefs {
  hydrated: boolean;
  isNetworkConnected: boolean;
  user: AuthUser | null;
  profile: FarmerProfile | null;
  localSelfieUri: string | null;
  creditRequests: CreditRequestRecord[];
  repayments: RepaymentRecord[];
  offlineQueue: QueuedCreditRequest[];
  isSyncingQueue: boolean;
  biometricUnlocked: boolean;
  creditDraft: CreditDraft;
  selectedCreditId: string | null;
  toast: ToastState | null;

  hydrate: () => Promise<void>;
  setNetworkConnected: (connected: boolean) => void;
  setBiometricUnlocked: (unlocked: boolean) => void;
  setLanguage: (lang: Language) => void;
  setThemeMode: (mode: ThemeMode) => void;
  setLargeText: (enabled: boolean) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  setOfflineModeSimulated: (enabled: boolean) => void;
  setDemoMode: (mode: HalisiDemoMode) => void;
  completeOnboarding: (consent: boolean) => void;

  signInUser: (user: AuthUser, token?: string) => Promise<void>;
  signOutUser: () => Promise<void>;

  completeEnrollment: (payload: EnrollmentPayload) => Promise<void>;
  markFaceVerified: (score: number) => Promise<void>;

  setCreditDraft: (partial: Partial<CreditDraft>) => void;
  resetCreditDraft: () => void;
  setSelectedCreditId: (id: string | null) => void;

  submitCreditApplication: (input: CreditSubmissionInput) => Promise<CreditRequestRecord | null>;
  removeQueuedCredit: (queueId: string) => Promise<void>;
  acceptCreditOffer: (creditId: string) => Promise<void>;
  recordRepayment: (creditId: string, amountUsd: number, note: string) => Promise<void>;
  syncOfflineQueue: () => Promise<void>;

  showToast: (toast: ToastState) => void;
  clearToast: () => void;
  wipeAllData: () => Promise<void>;
}

const DEFAULT_PREFS: PersistedPrefs = {
  language: 'fr',
  themeMode: 'dark',
  largeText: false,
  notificationsEnabled: true,
  offlineModeSimulated: false,
  demoMode: 'NORMAL',
  onboardingCompleted: false,
  consentAccepted: false,
};

async function persistPrefs(state: PersistedPrefs): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.PREFS, JSON.stringify(state));
  } catch (err: unknown) {
    console.warn('Failed to persist preferences:', err);
  }
}

function extractPrefs(s: AppState): PersistedPrefs {
  return {
    language: s.language,
    themeMode: s.themeMode,
    largeText: s.largeText,
    notificationsEnabled: s.notificationsEnabled,
    offlineModeSimulated: s.offlineModeSimulated,
    demoMode: s.demoMode,
    onboardingCompleted: s.onboardingCompleted,
    consentAccepted: s.consentAccepted,
  };
}

export const useAppStore = create<AppState>((set, get) => ({
  ...DEFAULT_PREFS,
  hydrated: false,
  isNetworkConnected: true,
  user: null,
  profile: null,
  localSelfieUri: null,
  creditRequests: [],
  repayments: [],
  offlineQueue: [],
  isSyncingQueue: false,
  biometricUnlocked: false,
  creditDraft: {},
  selectedCreditId: null,
  toast: null,

  hydrate: async () => {
    try {
      const [prefsRaw, userRaw, profileRaw, creditsRaw, repaymentsRaw, queueRaw, selfieUri] =
        await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.PREFS),
          AsyncStorage.getItem(STORAGE_KEYS.USER),
          AsyncStorage.getItem(STORAGE_KEYS.PROFILE),
          AsyncStorage.getItem(STORAGE_KEYS.CREDITS),
          AsyncStorage.getItem(STORAGE_KEYS.REPAYMENTS),
          AsyncStorage.getItem(STORAGE_KEYS.QUEUE),
          getLocalSelfie(),
        ]);

      const prefs = prefsRaw ? (JSON.parse(prefsRaw) as Partial<PersistedPrefs>) : {};
      const user = userRaw ? (JSON.parse(userRaw) as AuthUser) : null;
      const profile = profileRaw ? (JSON.parse(profileRaw) as FarmerProfile) : null;
      const creditRequests = creditsRaw ? (JSON.parse(creditsRaw) as CreditRequestRecord[]) : [];
      const repayments = repaymentsRaw ? (JSON.parse(repaymentsRaw) as RepaymentRecord[]) : [];
      const parsedQueue = queueRaw ? (JSON.parse(queueRaw) as Array<Partial<QueuedCreditRequest> & CreditSubmissionInput>) : [];
      const offlineQueue: QueuedCreditRequest[] = parsedQueue.map((item, idx) => ({
        ...item,
        queueId: item.queueId ?? `q_${Date.now()}_${idx}`,
        queuedAt: item.queuedAt ?? new Date().toISOString(),
        attempts: typeof item.attempts === 'number' ? item.attempts : 0,
      }));

      set({
        ...DEFAULT_PREFS,
        ...prefs,
        user,
        profile,
        localSelfieUri: selfieUri,
        creditRequests,
        repayments,
        offlineQueue,
        hydrated: true,
      });

      if (user && offlineQueue.length > 0 && get().isNetworkConnected && !get().offlineModeSimulated) {
        void get().syncOfflineQueue();
      }
    } catch (err: unknown) {
      console.error('Hydration error:', err);
      set({ hydrated: true });
    }
  },

  setNetworkConnected: (connected) => {
    const prev = get().isNetworkConnected;
    set({ isNetworkConnected: connected });
    if (!prev && connected && !get().offlineModeSimulated) {
      void get().syncOfflineQueue();
    }
  },

  setBiometricUnlocked: (biometricUnlocked) => set({ biometricUnlocked }),

  setLanguage: (language) => {
    set({ language });
    void persistPrefs(extractPrefs(get()));
  },

  setThemeMode: (themeMode) => {
    set({ themeMode });
    void persistPrefs(extractPrefs(get()));
  },

  setLargeText: (largeText) => {
    set({ largeText });
    void persistPrefs(extractPrefs(get()));
  },

  setNotificationsEnabled: (notificationsEnabled) => {
    set({ notificationsEnabled });
    void persistPrefs(extractPrefs(get()));
  },

  setOfflineModeSimulated: (offlineModeSimulated) => {
    set({ offlineModeSimulated });
    void persistPrefs(extractPrefs(get()));
    if (!offlineModeSimulated && get().isNetworkConnected) {
      void get().syncOfflineQueue();
    }
  },

  setDemoMode: (demoMode) => {
    set({ demoMode });
    void persistPrefs(extractPrefs(get()));
  },

  completeOnboarding: (consentAccepted) => {
    set({ onboardingCompleted: true, consentAccepted });
    void persistPrefs(extractPrefs(get()));
  },

  signInUser: async (user, token) => {
    if (token) {
      await saveSecureToken(token);
    }
    await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));

    let currentProfile = get().profile;
    if (!currentProfile || currentProfile.uid !== user.uid) {
      const now = new Date().toISOString();
      currentProfile = {
        uid: user.uid,
        displayName: user.displayName,
        email: user.email,
        identityStatus: 'unverified',
        hasSelfie: Boolean(get().localSelfieUri),
        createdAt: now,
        updatedAt: now,
      };

      if (!user.isDemo) {
        try {
          const remote = await fetchFarmerMetadataFromFirestore(user.uid);
          if (remote) {
            currentProfile = { ...currentProfile, ...remote };
          } else {
            await syncFarmerMetadataToFirestore(currentProfile);
          }
        } catch (err: unknown) {
          console.warn('Firestore profile sync skipped:', err);
        }
      }

      await AsyncStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(currentProfile));
    }

    set({ user, profile: currentProfile, biometricUnlocked: false });
  },

  signOutUser: async () => {
    try {
      const { auth } = getFirebaseServices();
      if (auth.currentUser) {
        await firebaseSignOut(auth);
      }
    } catch (err: unknown) {
      console.warn('Firebase signOut error:', err);
    }
    await deleteSecureToken();
    await AsyncStorage.removeItem(STORAGE_KEYS.USER);
    set({ user: null, biometricUnlocked: false });
  },

  completeEnrollment: async (payload) => {
    const { user, profile } = get();
    const savedSelfieUri = await saveLocalSelfie(payload.selfieUri);

    const halisi = provideHalisiService();
    await halisi.enrollUser({ ...payload, selfieUri: savedSelfieUri });

    const now = new Date().toISOString();
    const uid = user?.uid ?? profile?.uid ?? 'demo_farmer';
    const nextProfile: FarmerProfile = {
      uid,
      displayName: `${payload.firstName} ${payload.lastName}`.trim(),
      email: user?.email ?? profile?.email ?? 'producteur@mkulimapay.cd',
      identityStatus: 'pending',
      hasSelfie: true,
      lastName: payload.lastName,
      postName: payload.postName,
      firstName: payload.firstName,
      birthDate: payload.birthDate,
      gender: payload.gender,
      phone: payload.phone,
      province: payload.province,
      idDocType: payload.idDocType,
      idDocNumber: payload.idDocNumber,
      createdAt: profile?.createdAt ?? now,
      updatedAt: now,
    };

    await AsyncStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(nextProfile));
    set({ profile: nextProfile, localSelfieUri: savedSelfieUri });

    if (user && !user.isDemo && !get().offlineModeSimulated && get().isNetworkConnected) {
      try {
        await syncFarmerMetadataToFirestore(nextProfile);
      } catch (err: unknown) {
        console.warn('Firestore enrollment metadata sync deferred:', err);
      }
    }
  },

  markFaceVerified: async (score) => {
    const { profile, user } = get();
    if (!profile) return;
    const now = new Date().toISOString();
    const nextProfile: FarmerProfile = {
      ...profile,
      identityStatus: 'verified',
      faceVerifiedAt: now,
      verificationScore: score,
      updatedAt: now,
    };
    await AsyncStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(nextProfile));
    set({ profile: nextProfile, biometricUnlocked: true });

    if (user && !user.isDemo && !get().offlineModeSimulated && get().isNetworkConnected) {
      try {
        await syncFarmerMetadataToFirestore(nextProfile);
      } catch (err: unknown) {
        console.warn('Firestore verification metadata sync deferred:', err);
      }
    }
  },

  setCreditDraft: (partial) => {
    set((state) => ({ creditDraft: { ...state.creditDraft, ...partial } }));
  },

  resetCreditDraft: () => set({ creditDraft: {} }),

  setSelectedCreditId: (id) => set({ selectedCreditId: id }),

  submitCreditApplication: async (input) => {
    const { user, profile, offlineModeSimulated, isNetworkConnected, demoMode, offlineQueue } = get();
    const uid = user?.uid ?? profile?.uid ?? 'demo_farmer';
    const effectivelyOffline = offlineModeSimulated || !isNetworkConnected;

    if (effectivelyOffline) {
      const queuedItem: QueuedCreditRequest = {
        ...input,
        queueId: `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        queuedAt: new Date().toISOString(),
        attempts: 0,
      };
      const nextQueue = [queuedItem, ...offlineQueue];
      await AsyncStorage.setItem(STORAGE_KEYS.QUEUE, JSON.stringify(nextQueue));
      set({ offlineQueue: nextQueue, creditDraft: {} });
      get().showToast({
        message:
          get().language === 'sw'
            ? 'Ombi limehifadhiwa kwenye foleni ya ndani na litatumwa mtandao ukirudi.'
            : 'Demande enregistrée dans la file locale : elle sera envoyée au retour du réseau.',
        type: 'info',
      });
      return null;
    }

    const halisi = provideHalisiService();
    const record = await halisi.submitCreditRequest(uid, input, demoMode);

    if (user && !user.isDemo) {
      try {
        await syncCreditRequestToFirestore(record);
        record.synced = true;
      } catch (err: unknown) {
        console.warn('Firestore credit sync deferred:', err);
      }
    } else {
      record.synced = true;
    }

    const nextList = [record, ...get().creditRequests];
    await AsyncStorage.setItem(STORAGE_KEYS.CREDITS, JSON.stringify(nextList));
    set({ creditRequests: nextList, selectedCreditId: record.id, creditDraft: {} });
    return record;
  },

  removeQueuedCredit: async (queueId) => {
    const nextQueue = get().offlineQueue.filter((item) => item.queueId !== queueId);
    await AsyncStorage.setItem(STORAGE_KEYS.QUEUE, JSON.stringify(nextQueue));
    set({ offlineQueue: nextQueue });
  },

  acceptCreditOffer: async (creditId) => {
    const { creditRequests, user, offlineModeSimulated, isNetworkConnected } = get();
    const now = new Date().toISOString();
    const nextList = creditRequests.map((item) =>
      item.id === creditId ? { ...item, status: 'accepted' as const, updatedAt: now } : item
    );
    await AsyncStorage.setItem(STORAGE_KEYS.CREDITS, JSON.stringify(nextList));
    set({ creditRequests: nextList });

    const updated = nextList.find((c) => c.id === creditId);
    if (updated && user && !user.isDemo && !offlineModeSimulated && isNetworkConnected) {
      try {
        await syncCreditRequestToFirestore(updated);
      } catch (err: unknown) {
        console.warn('Firestore accept sync deferred:', err);
      }
    }
  },

  recordRepayment: async (creditId, amountUsd, note) => {
    const { creditRequests, repayments, user, offlineModeSimulated, isNetworkConnected } = get();
    const uid = user?.uid ?? 'demo_farmer';
    const now = new Date().toISOString();

    const repayment: RepaymentRecord = {
      id: `rep_${Date.now()}`,
      uid,
      creditId,
      amountUsd,
      note: note.trim() || 'Remboursement',
      synced: false,
      createdAt: now,
    };

    const nextCredits = creditRequests.map((c) => {
      if (c.id !== creditId) return c;
      const newPaid = Math.round((c.paidAmountUsd + amountUsd) * 100) / 100;
      const totalDue = Math.round(c.monthlyInstallmentUsd * c.durationMonths * 100) / 100;
      const status = newPaid >= totalDue ? ('completed' as const) : ('repaying' as const);
      return { ...c, paidAmountUsd: newPaid, status, updatedAt: now };
    });

    const nextRepayments = [repayment, ...repayments];
    await AsyncStorage.setItem(STORAGE_KEYS.CREDITS, JSON.stringify(nextCredits));
    await AsyncStorage.setItem(STORAGE_KEYS.REPAYMENTS, JSON.stringify(nextRepayments));
    set({ creditRequests: nextCredits, repayments: nextRepayments });

    if (user && !user.isDemo && !offlineModeSimulated && isNetworkConnected) {
      try {
        await syncRepaymentToFirestore(repayment);
        const updatedCredit = nextCredits.find((c) => c.id === creditId);
        if (updatedCredit) {
          await syncCreditRequestToFirestore(updatedCredit);
        }
      } catch (err: unknown) {
        console.warn('Firestore repayment sync deferred:', err);
      }
    }
  },

  syncOfflineQueue: async () => {
    const {
      offlineQueue,
      isSyncingQueue,
      user,
      profile,
      demoMode,
      offlineModeSimulated,
      isNetworkConnected,
    } = get();
    if (isSyncingQueue || offlineQueue.length === 0 || offlineModeSimulated || !isNetworkConnected) {
      return;
    }

    set({ isSyncingQueue: true });
    const uid = user?.uid ?? profile?.uid ?? 'demo_farmer';
    const halisi = provideHalisiService();
    const remaining: QueuedCreditRequest[] = [];
    const created: CreditRequestRecord[] = [];

    try {
      for (const item of offlineQueue) {
        try {
          const rec = await halisi.submitCreditRequest(
            uid,
            {
              crop: item.crop,
              areaHa: item.areaHa,
              harvestMonth: item.harvestMonth,
              experienceYears: item.experienceYears,
              monthlyIncomeUsd: item.monthlyIncomeUsd,
              amountUsd: item.amountUsd,
              durationMonths: item.durationMonths,
              purpose: item.purpose,
              language: item.language,
            },
            demoMode === 'ECHEC_RESEAU' ? 'NORMAL' : demoMode
          );
          if (user && !user.isDemo) {
            await syncCreditRequestToFirestore(rec);
          }
          rec.synced = true;
          created.push(rec);
        } catch (err: unknown) {
          console.warn('Offline queue item failed:', err);
          remaining.push({
            ...item,
            attempts: item.attempts + 1,
            lastError: err instanceof Error ? err.message : 'Erreur réseau',
          });
        }
      }

      const nextCredits = created.length > 0 ? [...created, ...get().creditRequests] : get().creditRequests;
      if (created.length > 0) {
        await AsyncStorage.setItem(STORAGE_KEYS.CREDITS, JSON.stringify(nextCredits));
      }
      await AsyncStorage.setItem(STORAGE_KEYS.QUEUE, JSON.stringify(remaining));
      set({ creditRequests: nextCredits, offlineQueue: remaining });

      if (created.length > 0) {
        get().showToast({
          message:
            get().language === 'sw'
              ? `Maombi ${created.length} yamesawazishwa.`
              : `${created.length} demande(s) hors ligne synchronisée(s).`,
          type: 'success',
        });
      }
    } finally {
      set({ isSyncingQueue: false });
    }
  },

  showToast: (toast) => set({ toast }),
  clearToast: () => set({ toast: null }),

  wipeAllData: async () => {
    const { user } = get();
    if (user && !user.isDemo) {
      try {
        await deleteAllUserFirestoreMetadata(user.uid);
      } catch (err: unknown) {
        console.warn('Firestore delete error:', err);
      }
    }
    try {
      const { auth } = getFirebaseServices();
      if (auth.currentUser) {
        await firebaseSignOut(auth);
      }
    } catch (err: unknown) {
      console.warn('Firebase signOut error:', err);
    }

    await deleteLocalSelfie();
    await deleteSecureToken();
    await Promise.all([
      AsyncStorage.removeItem(STORAGE_KEYS.PREFS),
      AsyncStorage.removeItem(STORAGE_KEYS.USER),
      AsyncStorage.removeItem(STORAGE_KEYS.PROFILE),
      AsyncStorage.removeItem(STORAGE_KEYS.CREDITS),
      AsyncStorage.removeItem(STORAGE_KEYS.REPAYMENTS),
      AsyncStorage.removeItem(STORAGE_KEYS.QUEUE),
    ]);

    set({
      ...DEFAULT_PREFS,
      hydrated: true,
      user: null,
      profile: null,
      localSelfieUri: null,
      creditRequests: [],
      repayments: [],
      offlineQueue: [],
      isSyncingQueue: false,
      biometricUnlocked: false,
      creditDraft: {},
      selectedCreditId: null,
      toast: null,
    });
  },
}));
