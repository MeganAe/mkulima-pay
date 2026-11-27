import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import {
  getFirestore,
  Firestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  getDocs,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { CreditRequestRecord, FarmerProfile, RepaymentRecord } from '../types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

export function getFirebaseServices(): { app: FirebaseApp; auth: Auth; db: Firestore } {
  if (!appInstance) {
    appInstance = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
    authInstance = getAuth(appInstance);
    dbInstance = getFirestore(appInstance, firebaseConfig.firestoreDatabaseId);
  }
  return {
    app: appInstance,
    auth: authInstance!,
    db: dbInstance!,
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const { auth } = getFirebaseServices();
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  const { db } = getFirebaseServices();
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error: unknown) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export async function syncFarmerMetadataToFirestore(profile: FarmerProfile): Promise<void> {
  const { auth, db } = getFirebaseServices();
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    return;
  }

  const path = `users/${profile.uid}`;
  const docRef = doc(db, 'users', profile.uid);

  // Strip any accidental undefined fields and strictly avoid biometric images
  const basePayload: Record<string, unknown> = {
    uid: profile.uid,
    displayName: profile.displayName.slice(0, 100),
    email: profile.email.slice(0, 150),
    identityStatus: profile.identityStatus,
    hasSelfie: Boolean(profile.hasSelfie),
    updatedAt: serverTimestamp(),
  };

  if (profile.lastName) basePayload.lastName = profile.lastName.slice(0, 60);
  if (profile.postName) basePayload.postName = profile.postName.slice(0, 60);
  if (profile.firstName) basePayload.firstName = profile.firstName.slice(0, 60);
  if (profile.birthDate) basePayload.birthDate = profile.birthDate.slice(0, 20);
  if (profile.gender) basePayload.gender = profile.gender;
  if (profile.phone) basePayload.phone = profile.phone.slice(0, 15);
  if (profile.province) basePayload.province = profile.province.slice(0, 60);
  if (profile.idDocType) basePayload.idDocType = profile.idDocType;
  if (profile.idDocNumber) basePayload.idDocNumber = profile.idDocNumber.slice(0, 40);
  if (profile.faceVerifiedAt) basePayload.faceVerifiedAt = profile.faceVerifiedAt.slice(0, 40);
  if (typeof profile.verificationScore === 'number') {
    basePayload.verificationScore = Math.max(0, Math.min(100, profile.verificationScore));
  }

  try {
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      await setDoc(docRef, { ...basePayload, createdAt: serverTimestamp() });
    } else {
      await updateDoc(docRef, basePayload);
    }
  } catch (error: unknown) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchFarmerMetadataFromFirestore(
  uid: string
): Promise<Partial<FarmerProfile> | null> {
  const { auth, db } = getFirebaseServices();
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    return null;
  }
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid ?? uid),
      displayName: typeof data.displayName === 'string' ? data.displayName : undefined,
      email: typeof data.email === 'string' ? data.email : undefined,
      identityStatus:
        data.identityStatus === 'verified' ||
        data.identityStatus === 'pending' ||
        data.identityStatus === 'unverified'
          ? data.identityStatus
          : 'unverified',
      hasSelfie: Boolean(data.hasSelfie),
      lastName: typeof data.lastName === 'string' ? data.lastName : undefined,
      postName: typeof data.postName === 'string' ? data.postName : undefined,
      firstName: typeof data.firstName === 'string' ? data.firstName : undefined,
      birthDate: typeof data.birthDate === 'string' ? data.birthDate : undefined,
      gender: data.gender === 'M' || data.gender === 'F' ? data.gender : undefined,
      phone: typeof data.phone === 'string' ? data.phone : undefined,
      province: typeof data.province === 'string' ? data.province : undefined,
      idDocType:
        data.idDocType === 'voter_card' ||
        data.idDocType === 'passport' ||
        data.idDocType === 'driver_license' ||
        data.idDocType === 'attestation'
          ? data.idDocType
          : undefined,
      idDocNumber: typeof data.idDocNumber === 'string' ? data.idDocNumber : undefined,
      faceVerifiedAt: typeof data.faceVerifiedAt === 'string' ? data.faceVerifiedAt : undefined,
      verificationScore:
        typeof data.verificationScore === 'number' ? data.verificationScore : undefined,
    };
  } catch (error: unknown) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function syncCreditRequestToFirestore(req: CreditRequestRecord): Promise<void> {
  const { auth, db } = getFirebaseServices();
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    return;
  }
  const path = `creditRequests/${req.id}`;
  const docRef = doc(db, 'creditRequests', req.id);
  try {
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) {
      await setDoc(docRef, {
        id: req.id,
        uid: auth.currentUser.uid,
        crop: req.crop,
        areaHa: req.areaHa,
        harvestMonth: req.harvestMonth,
        experienceYears: req.experienceYears,
        monthlyIncomeUsd: req.monthlyIncomeUsd,
        amountUsd: req.amountUsd,
        durationMonths: req.durationMonths,
        purpose: req.purpose,
        riskScore: req.riskScore,
        riskLevel: req.riskLevel,
        monthlyInstallmentUsd: req.monthlyInstallmentUsd,
        status: req.status,
        paidAmountUsd: req.paidAmountUsd,
        reasons: req.reasons.slice(0, 6),
        advice: req.advice.slice(0, 6),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        status: req.status,
        paidAmountUsd: req.paidAmountUsd,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error: unknown) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncRepaymentToFirestore(rep: RepaymentRecord): Promise<void> {
  const { auth, db } = getFirebaseServices();
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    return;
  }
  const path = `repayments/${rep.id}`;
  try {
    await setDoc(doc(db, 'repayments', rep.id), {
      id: rep.id,
      uid: auth.currentUser.uid,
      creditId: rep.creditId,
      amountUsd: rep.amountUsd,
      note: rep.note.slice(0, 120),
      createdAt: serverTimestamp(),
    });
  } catch (error: unknown) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAllUserFirestoreMetadata(uid: string): Promise<void> {
  const { auth, db } = getFirebaseServices();
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    return;
  }

  try {
    const reqQuery = query(collection(db, 'creditRequests'), where('uid', '==', uid));
    const reqSnap = await getDocs(reqQuery);
    for (const d of reqSnap.docs) {
      await deleteDoc(d.ref);
    }
    await deleteDoc(doc(db, 'users', uid));
  } catch (error: unknown) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}
