# humiOS Firestore Security Specification

## 1. Data Invariants
1. All writes require `request.auth != null && request.auth.token.email_verified == true`.
2. Users cannot self-assign `hr`, `leadership`, or admin roles on `/users/{uid}`.
3. PII (`corporateEmail`, `personalEmail`, `govIdCommitment`, `zkpProofHash`) is strictly isolated in `/users/{uid}/private/{docId}` and readable only by the document owner or verified admin.
4. `ownerId` is immutable after creation and must match `request.auth.uid` on user-created documents.
5. Human-in-the-loop invariant: Only verified HR/Admin accounts can set `candidates.humanDecision` to `'rejected'`, `'shortlisted'`, `'offer_extended'`, or `'interview_scheduled'`.
6. Every document ID validated by `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars) on single-document operations (`get`, `create`, `update`, `delete`).
7. Every `allow list` rule enforces explicit `resource.data.ownerId == request.auth.uid` or `isAdmin()` (or `resource.data.status == 'active'` strictly for public job listings).
8. Every string field enforces explicit `.size()` bounds and arrays enforce bounded `.size()` limits.
9. `createdAt` and `updatedAt` are server-verified via `request.time`.

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Unverified Admin Email Spoof**: `{ auth: { email: 'dayathhakur@gmail.com', email_verified: false } }` writing `/orgSettings/default` -> DENIED.
2. **Self-Assigned Leadership Role**: User creating `/users/{uid}` with `{ role: 'leadership' }` -> DENIED.
3. **Shadow Ghost Field**: Creating `/jobs/{id}` with `{ isVerified: true, extra: 'x' }` -> DENIED (`hasOnly` check).
4. **Cross-User PII Read**: Non-owner `get /users/victim/private/info` -> DENIED.
5. **OwnerId Poisoning**: Creating `/leaveRequests/{id}` with `ownerId: 'someone-else'` -> DENIED.
6. **Candidate Self-Approval**: Candidate updating `/candidates/{id}` setting `humanDecision: 'offer_extended'` -> DENIED.
7. **ID Poisoning**: Creating `/jobs/` with 300-char ID containing spaces or `$` -> DENIED (`isValidId`).
8. **Blanket List Scraping**: Non-admin querying `/documents` without `where('ownerId', '==', uid)` -> DENIED.
9. **Array Flood**: Creating `/jobs/{id}` with 500 strings in `skills` -> DENIED (`skills.size() <= 20`).
10. **Immutable Field Overwrite**: Updating `/leaveRequests/{id}` changing `createdAt` or `ownerId` -> DENIED.
11. **Value Poisoning on Update**: Updating `/candidates/{id}` with `humanDecision: true` (wrong type) -> DENIED.
12. **Client Timestamp Forgery**: Creating `/attendanceLogs/{id}` with backdated `createdAt` -> DENIED (`== request.time`).

## 3. Rules Verification Summary
- All `allow` blocks call `isValid[Entity](incoming())` on both `create` and `update`.
- Catch-all default deny sits at the top of `match /databases/{database}/documents`.
- Every `update` block uses explicit action branches guarded by `affectedKeys().hasOnly(...)`.
- Verified admin email requires `request.auth.token.email_verified == true`.
