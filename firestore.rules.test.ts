/**
 * Phase 0 Security Specification Test Suite ("Dirty Dozen" Verification Matrix)
 * Validates that every adversarial payload targeting Identity, Integrity, and State
 * is rejected with PERMISSION_DENIED by firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  actorUid: string;
  emailVerified: boolean;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcingRule: string;
}

export const DIRTY_DOZEN_SECURITY_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'PII Cross-User Read',
    actorUid: 'userB',
    emailVerified: true,
    operation: 'get',
    path: '/users/userA',
    expectedResult: 'PERMISSION_DENIED',
    enforcingRule: 'isOwner(userId) strict per-account isolation',
  },
  {
    id: 2,
    name: 'Unverified Email Profile Create',
    actorUid: 'userA',
    emailVerified: false,
    operation: 'create',
    path: '/users/userA',
    payload: { ownerId: 'userA', email: 'unverified@example.com' },
    expectedResult: 'PERMISSION_DENIED',
    enforcingRule: 'isVerifiedUser()',
  },
  {
    id: 3,
    name: 'Cross-User Enumeration & Unverified Admin Spoofing',
    actorUid: 'attacker',
    emailVerified: false,
    operation: 'list',
    path: '/users',
    expectedResult: 'PERMISSION_DENIED',
    enforcingRule: 'allow list: if false on /users; strict isOwner(userId) everywhere',
  },
  {
    id: 4,
    name: 'Shadow Field Injection on Create (isAdmin: true)',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'create',
    path: '/users/userA',
    payload: {
      ownerId: 'userA',
      email: 'a@gmail.com',
      displayName: 'Aarav',
      studentName: 'Aarav',
      activeGrade: 5,
      preferredLanguage: 'ne',
      themeMode: 'system',
      dailyGoalMinutes: 45,
      stars: 0,
      streakDays: 1,
      accountType: 'student',
      isAdmin: true,
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcingRule: 'isValidUserProfile -> data.keys().hasOnly(...)',
  },
  {
    id: 5,
    name: 'Identity Spoofing on Subcollection',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'create',
    path: '/users/userA/readingProgress/book_1',
    payload: { ownerId: 'userB', bookId: 'book_1' },
    expectedResult: 'PERMISSION_DENIED',
    enforcingRule: 'isValidReadingProgress -> data.ownerId == request.auth.uid',
  },
  {
    id: 6,
    name: 'Client Timestamp Forgery',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'create',
    path: '/users/userA/studySessions/sess_1',
    payload: { ownerId: 'userA', createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
    enforcingRule: 'incoming().createdAt == request.time',
  },
  {
    id: 7,
    name: 'Orphaned Subcollection Write Without Parent User',
    actorUid: 'userNew',
    emailVerified: true,
    operation: 'create',
    path: '/users/userNew/scienceProgress/topic_1',
    payload: { ownerId: 'userNew', grade: 5, branch: 'biology' },
    expectedResult: 'PERMISSION_DENIED',
    enforcingRule: 'hasParentUser(userId) Master Gate get()/exists()',
  },
  {
    id: 8,
    name: 'ID Poisoning Attack',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'create',
    path: '/users/userA/readingProgress/evil$id..poison',
    payload: { ownerId: 'userA' },
    expectedResult: 'PERMISSION_DENIED',
    enforcingRule: 'isValidId(progressId)',
  },
  {
    id: 9,
    name: 'Immutable Field Tampering (createdAt / email)',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'update',
    path: '/users/userA',
    payload: { email: 'hijacked@gmail.com' },
    expectedResult: 'PERMISSION_DENIED',
    enforcingRule: 'incoming().email == existing().email && affectedKeys().hasOnly(...)',
  },
  {
    id: 10,
    name: 'Value Poisoning on Allowed Key (oversized studentName / out-of-range grade)',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'update',
    path: '/users/userA',
    payload: { studentName: 'X'.repeat(500), activeGrade: 99 },
    expectedResult: 'PERMISSION_DENIED',
    enforcingRule: 'isValidUserProfile -> studentName.size() <= 120 && activeGrade <= 10',
  },
  {
    id: 11,
    name: 'Terminal State Violation on Reviewed Assignment',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'update',
    path: '/users/userA/assignments/hw_1',
    payload: { status: 'assigned' },
    expectedResult: 'PERMISSION_DENIED',
    enforcingRule: "existing().status != 'reviewed'",
  },
  {
    id: 12,
    name: 'Self-Admin Privilege Escalation',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'create',
    path: '/admins/userA',
    payload: { email: 'userA@gmail.com' },
    expectedResult: 'PERMISSION_DENIED',
    enforcingRule: 'match /admins/{adminId} { allow write: if false; }',
  },
];
