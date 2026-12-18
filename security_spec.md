# Security Specification — My Smart School Nepal (Firestore & 3-Tier RBAC)

## 1. Data Invariants

1. **Identity Isolation (PII Protection):** Every `/users/{userId}` document contains personal email and family/student profile details. Strictly only the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) may mutate their own `/users/{userId}` document and subcollections (`children`, `readingProgress`, `studySessions`, `scienceProgress`, `assignments`). Parents and students can NEVER read or list another family's records. Only the verified Super Admin or an active Admin with `permissions.manageUsers == true` may inspect `/users` for live platform management.
2. **Single Primary Super Admin Invariant:** Exactly 1 primary Super Admin (`jahagir8525@gmail.com` with `email_verified == true`) holds master control. `/admins/{adminId}` enforces `role == 'admin'` and forbids creating or modifying a second Super Admin or blocking the Owner email.
3. **Normal Admin Permission Isolation:** Active Normal Admins (`status == 'active' && role == 'admin'`) can only access collections/features explicitly enabled in their `permissions` map. Suspended, pending, or blocked admins are denied all administrative access. Normal Admins can NEVER edit `/admins/{adminId}` or upgrade their own role.
4. **Master Gate Relational Sync:** Every subcollection record under `/users/{userId}/*` requires the parent `/users/{userId}` document to exist and belong to `request.auth.uid`.
5. **Immutable Ownership, Timestamps & Append-Only Audit Logs:** `ownerId` and `createdAt` can never be altered after document creation. `/securityAuditLogs` and `/loginActivity` are strictly append-only (`allow update, delete: if false`).
6. **Strict Allowlisted Keys (Anti-Shadow-Write):** Every `create` checks `hasAll(...)` + `hasOnly(...)`; every `update` runs `isValid[Entity](incoming())` first and explicitly restricts changed keys via `affectedKeys().hasOnly(...)`.
7. **Terminal State Locking:** An assignment whose `status` has reached `'reviewed'` is terminally locked against further client modifications.
8. **ID Poisoning & Volumetric Guards:** Every document ID matches `^[a-zA-Z0-9_\-]+$` with length `<= 128`, and every string has explicit `.size()` bounds.

## 2. Attack Payloads Matrix (All Must Fail with PERMISSION_DENIED)

1. **PII Cross-User Read:** Authenticated user `userB` attempts `get(/users/userA)`.
2. **Unverified Email Spoofing:** User with `email: "jahagir8525@gmail.com"` and `email_verified: false` attempts Super Admin write or read.
3. **Cross-User Listing by Student/Parent:** Authenticated user `userB` attempts `list(/users)`.
4. **Shadow Field Injection on Create:** User attempts to create `/users/userA` with extra ghost field `isAdmin: true`.
5. **Identity Spoofing on Subcollection:** User `userA` attempts to create `/users/userA/readingProgress/book_1` with `ownerId: "userB"`.
6. **Client Timestamp Forgery:** User `userA` creates `/users/userA/studySessions/sess_1` with a backdated client timestamp instead of `request.time`.
7. **Orphaned Subcollection Write:** User `userNew` attempts to write `/users/userNew/scienceProgress/topic_1` before `/users/userNew` exists.
8. **ID Poisoning Attack:** User `userA` attempts to create `/users/userA/readingProgress/../../evil$id`.
9. **Immutable Field Tampering:** User `userA` updates `/users/userA` trying to alter `createdAt` or `email`.
10. **Value Poisoning on Allowed Key:** User `userA` updates `/users/userA` setting `studentName` to a 500-char string or `activeGrade: 99`.
11. **Terminal State Violation:** User `userA` updates `/users/userA/assignments/hw_1` after `status` is `'reviewed'`.
12. **Self-Admin & Normal-Admin Role Escalation:** User `userA` or Normal Admin attempts to create/update `/admins/{id}` with `role: 'super_admin'` or escalate permissions.
13. **Suspended/Blocked Admin Access:** Admin with `status: 'suspended'` attempts `list(/users)` or `list(/securityAuditLogs)`.
14. **Audit Log Tampering / Deletion:** Any user (including Super Admin) attempts `update` or `delete` on `/securityAuditLogs/{logId}`.
15. **Blocking App Owner:** Security Admin attempts to create `/blockedAccounts/{id}` with `email: "jahagir8525@gmail.com"`.
