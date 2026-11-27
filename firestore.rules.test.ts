/**
 * Security test specification verifying the 12 adversarial payloads against firestore.rules.
 * Executed against the Firebase Emulator Suite when running rule verification tests.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: 'users' | 'creditRequests' | 'repayments';
  operation: 'get' | 'list' | 'create' | 'update';
  expected: 'PERMISSION_DENIED';
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Read',
    collection: 'users',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payload: { auth: null, targetDoc: 'users/farmer1' },
  },
  {
    id: 2,
    name: 'Cross-User PII Read',
    collection: 'users',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payload: { authUid: 'farmer1', targetDoc: 'users/farmer2' },
  },
  {
    id: 3,
    name: 'Unverified Email Write',
    collection: 'users',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'farmer1', emailVerified: false },
  },
  {
    id: 4,
    name: 'UID Spoofing on Create',
    collection: 'users',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { authUid: 'farmer1', uid: 'farmer2' },
  },
  {
    id: 5,
    name: 'Shadow Biometric Field',
    collection: 'users',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'farmer1', selfieBase64: 'data:image/jpeg;base64,AAA' },
  },
  {
    id: 6,
    name: 'Privilege Escalation Shadow Field',
    collection: 'users',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'farmer1', isAdmin: true },
  },
  {
    id: 7,
    name: 'Invalid DRC Phone Pattern',
    collection: 'users',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'farmer1', phone: '+15551234567' },
  },
  {
    id: 8,
    name: 'ID Poisoning',
    collection: 'creditRequests',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'x'.repeat(300) },
  },
  {
    id: 9,
    name: 'Client Timestamp Forgery',
    collection: 'creditRequests',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 10,
    name: 'Terminal State Re-opening',
    collection: 'creditRequests',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { existingStatus: 'completed', status: 'accepted' },
  },
  {
    id: 11,
    name: 'Orphan Repayment Injection',
    collection: 'repayments',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { creditId: 'ghost_credit_nonexistent', amountUsd: 50 },
  },
  {
    id: 12,
    name: 'Unscoped List Query Scraping',
    collection: 'creditRequests',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payload: { authUid: 'farmer1', queryWithoutUidFilter: true },
  },
];
