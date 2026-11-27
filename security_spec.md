# Security Specification — Mkulima Pay Firestore Rules

## 1. Data Invariants
1. **Owner-Only PII Isolation**: Every document in `/users/{userId}` contains farmer PII (`phone`, `idDocNumber`, `email`). Only the authenticated owner (`request.auth.uid == userId`) with `email_verified == true` may read, create, update, or delete their own document.
2. **Non-Biometric Metadata Guarantee**: Firestore strictly stores metadata (`hasSelfie`, `identityStatus`, `verificationScore`) and rejects unknown/shadow fields (`selfieBase64`, `faceEmbedding`, `role`, `isAdmin`).
3. **Referential & Owner Integrity**: Every `/creditRequests/{requestId}` belongs to `uid == request.auth.uid`. Every `/repayments/{repaymentId}` must reference an existing parent `/creditRequests/{creditId}` owned by `request.auth.uid`.
4. **Temporal & Terminal Immutability**: `createdAt` must equal `request.time` on creation and never change on update. Once a `CreditRequest` reaches `completed` or `rejected`, terminal locking prevents subsequent modifications.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: `GET /users/farmer1` without `request.auth`.
2. **Cross-User PII Read**: `GET /users/farmer2` signed in as `farmer1`.
3. **Unverified Email Write**: `CREATE /users/farmer1` with `email_verified: false`.
4. **UID Spoofing on Create**: `CREATE /users/farmer1` with `uid: "farmer2"`.
5. **Shadow Biometric Field**: `CREATE /users/farmer1` including `"selfieBase64": "data:image/jpeg..."`.
6. **Privilege Escalation Shadow Field**: `UPDATE /users/farmer1` adding `"isAdmin": true`.
7. **Invalid DRC Phone Pattern**: `UPDATE /users/farmer1` with `"phone": "+15551234567"`.
8. **ID Poisoning**: `CREATE /creditRequests/<1500-char-id>` exceeding 128 chars or containing invalid symbols.
9. **Client Timestamp Forgery**: `CREATE /creditRequests/req1` with `"createdAt": "2020-01-01T00:00:00Z"` instead of `request.time`.
10. **Terminal State Re-opening**: `UPDATE /creditRequests/req_completed` changing `status` from `"completed"` back to `"accepted"`.
11. **Orphan Repayment Injection**: `CREATE /repayments/rep1` referencing a non-existent `creditId: "ghost_credit"`.
12. **Unscoped List Query Scraping**: `LIST /creditRequests` without filtering `where('uid', '==', auth.uid)`.
