import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type Auth,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

export const firebaseApp: FirebaseApp = initializeApp(firebaseConfig);
export const db: Firestore = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);
export const auth: Auth = getAuth(firebaseApp);

const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({ prompt: 'select_account' });

const persistenceReady = setPersistence(auth, browserLocalPersistence).catch(() => {});
const GMAIL_REDIRECT_PENDING_KEY = 'mss_gmail_redirect_pending';

export function resolveFirebaseUserEmail(
  fbUser: FirebaseUser | null | undefined,
  extraEmail?: string | null
): string | null {
  if (!fbUser) return extraEmail?.trim() || null;
  if (fbUser.email && fbUser.email.trim()) return fbUser.email.trim();
  const providerEmail = fbUser.providerData?.find((p) => p?.email && p.email.trim())?.email;
  if (providerEmail && providerEmail.trim()) return providerEmail.trim();
  if (extraEmail && extraEmail.trim()) return extraEmail.trim();
  return null;
}

export const USER_ID_AUTH_DOMAIN = 'accounts.mysmartschool.app';
const USER_ID_PATTERN = /^[a-z0-9][a-z0-9._-]{2,39}$/;

export function normalizeUserId(raw: string): string {
  return (raw || '').trim().toLowerCase().replace(/^@+/, '').replace(/\s+/g, '');
}

export function isValidUserIdFormat(raw: string): boolean {
  const normalized = normalizeUserId(raw);
  return USER_ID_PATTERN.test(normalized);
}

export function userIdToAuthEmail(rawUserId: string): string {
  const normalized = normalizeUserId(rawUserId);
  if (!USER_ID_PATTERN.test(normalized)) {
    throw new Error('INVALID_USER_ID');
  }
  return `${normalized}@${USER_ID_AUTH_DOMAIN}`;
}

export function isUserIdAuthEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const lower = email.trim().toLowerCase();
  return lower.endsWith(`@${USER_ID_AUTH_DOMAIN}`);
}

export function formatAccountIdentifier(email: string | null | undefined): string {
  if (!email) return '';
  const trimmed = email.trim();
  if (isUserIdAuthEmail(trimmed)) {
    return trimmed.slice(0, -(USER_ID_AUTH_DOMAIN.length + 1));
  }
  return trimmed;
}

function canUseCloudSync(fbUser: FirebaseUser | null | undefined): fbUser is FirebaseUser {
  if (!fbUser?.uid) return false;
  const email = resolveFirebaseUserEmail(fbUser);
  if (!email) return false;
  return Boolean(fbUser.emailVerified || isUserIdAuthEmail(email));
}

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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Startup connectivity test (mandatory per Firebase SDK validation pattern)
async function testConnection(): Promise<void> {
  if (typeof window === 'undefined' || !navigator.onLine) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export type CloudAccountType = 'student' | 'parent' | 'general';

export interface CloudUserProfile {
  ownerId: string;
  email: string;
  displayName: string;
  photoURL?: string;
  studentName: string;
  activeGrade: number;
  preferredLanguage: 'ne' | 'en' | 'ur';
  themeMode: 'system' | 'light' | 'dark';
  dailyGoalMinutes: number;
  stars: number;
  streakDays: number;
  accountType: CloudAccountType;
}

export interface CloudScienceProgress {
  ownerId: string;
  grade: number;
  branch: 'biology' | 'physics' | 'chemistry' | 'earth_space';
  topicTitle: string;
  experimentDone: boolean;
  quizScore: number;
  quizTotal: number;
}

export interface CloudChildProfile {
  id: string;
  ownerId: string;
  name: string;
  loginId: string;
  gradeNumber: number;
  academicYear: string;
  dailyGoalMinutes: number;
  passcodeHash?: string;
  avatarColor?: string;
}

export interface CloudReadingProgressRecord {
  id: string;
  ownerId: string;
  bookId: string;
  bookTitle: string;
  subjectName: string;
  lastPage: number;
  totalPages: number;
  totalReadingMinutes: number;
  bookmarksCount: number;
}

export interface CloudStudySessionRecord {
  id: string;
  ownerId: string;
  subjectName: string;
  activityType: 'reading' | 'ai_teacher' | 'practice_qa' | 'exam' | 'homework' | 'science_lab' | 'computer_lab' | 'quran';
  durationMinutes: number;
  dateKey: string;
  summary: string;
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export function sanitizeDocId(raw: string, fallback = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  if (cleaned && VALID_ID_RE.test(cleaned)) return cleaned;
  return `${fallback}_${Date.now()}`.slice(0, 120);
}

function clampString(val: string | undefined | null, maxLen: number, fallback = ''): string {
  const trimmed = (val || '').trim();
  if (!trimmed) return fallback.slice(0, maxLen);
  return trimmed.slice(0, maxLen);
}

function clampInt(val: number, min: number, max: number): number {
  const n = Math.round(Number.isFinite(val) ? val : min);
  return Math.max(min, Math.min(max, n));
}

function sanitizeLanguage(val: string | undefined): 'ne' | 'en' | 'ur' {
  if (val === 'en' || val === 'ur') return val;
  return 'ne';
}

function sanitizeTheme(val: string | undefined): 'system' | 'light' | 'dark' {
  if (val === 'light' || val === 'dark') return val;
  return 'system';
}

function sanitizeAccountType(val: string | undefined): CloudAccountType {
  if (val === 'parent') return 'parent';
  if (val === 'general') return 'general';
  return 'student';
}

export interface GmailSignInOutcome {
  user: FirebaseUser | null;
  email: string | null;
  redirected?: boolean;
}

export async function signInWithGmailPopup(): Promise<GmailSignInOutcome> {
  await persistenceReady;
  const isTopLevelWindow = typeof window !== 'undefined' && window.self === window.top;

  try {
    const result = await signInWithPopup(auth, googleProvider);
    const profile = getAdditionalUserInfo(result)?.profile as { email?: unknown } | undefined;
    const extraEmail = typeof profile?.email === 'string' ? profile.email : null;
    let user = result.user;
    let resolvedEmail = resolveFirebaseUserEmail(user, extraEmail);
    if (!resolvedEmail && user) {
      await user.reload().catch(() => {});
      user = auth.currentUser || user;
      resolvedEmail = resolveFirebaseUserEmail(user, extraEmail);
    }
    return { user, email: resolvedEmail };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    if (
      isTopLevelWindow &&
      (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment')
    ) {
      try {
        sessionStorage.setItem(GMAIL_REDIRECT_PENDING_KEY, '1');
      } catch {
        // ignore storage restrictions
      }
      await signInWithRedirect(auth, googleProvider);
      return { user: null, email: null, redirected: true };
    }
    throw err;
  }
}

export async function consumeGmailRedirectResult(): Promise<{
  user: FirebaseUser | null;
  email: string | null;
  fromRedirect: boolean;
  error?: unknown;
}> {
  await persistenceReady;
  let wasPending = false;
  try {
    wasPending = sessionStorage.getItem(GMAIL_REDIRECT_PENDING_KEY) === '1';
  } catch {
    // ignore
  }
  try {
    const result = await getRedirectResult(auth);
    if (wasPending) {
      try {
        sessionStorage.removeItem(GMAIL_REDIRECT_PENDING_KEY);
      } catch {
        // ignore
      }
    }
    if (!result?.user) {
      return { user: null, email: null, fromRedirect: wasPending };
    }
    const profile = getAdditionalUserInfo(result)?.profile as { email?: unknown } | undefined;
    const extraEmail = typeof profile?.email === 'string' ? profile.email : null;
    let user = result.user;
    let resolvedEmail = resolveFirebaseUserEmail(user, extraEmail);
    if (!resolvedEmail) {
      await user.reload().catch(() => {});
      user = auth.currentUser || user;
      resolvedEmail = resolveFirebaseUserEmail(user, extraEmail);
    }
    return { user, email: resolvedEmail, fromRedirect: true };
  } catch (error) {
    if (wasPending) {
      try {
        sessionStorage.removeItem(GMAIL_REDIRECT_PENDING_KEY);
      } catch {
        // ignore
      }
    }
    return { user: null, email: null, fromRedirect: wasPending, error };
  }
}

export interface UserIdAuthOutcome {
  user: FirebaseUser;
  userId: string;
  email: string;
  displayName: string;
}

export async function createAccountWithUserId(params: {
  fullName: string;
  userId: string;
  password: string;
}): Promise<UserIdAuthOutcome> {
  await persistenceReady;
  const cleanName = params.fullName.trim().slice(0, 120);
  const cleanUserId = normalizeUserId(params.userId);
  const email = userIdToAuthEmail(cleanUserId);

  const cred = await createUserWithEmailAndPassword(auth, email, params.password);
  if (cleanName) {
    await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
  }
  // Ensure the newly minted ID token (including synthetic email claim) is attached
  // before the very first Firestore transaction checks isUserIdAccount().
  await cred.user.getIdToken(true).catch(() => {});
  return {
    user: cred.user,
    userId: cleanUserId,
    email,
    displayName: cleanName || cleanUserId,
  };
}

export async function signInWithUserId(params: {
  userId: string;
  password: string;
}): Promise<UserIdAuthOutcome> {
  await persistenceReady;
  const cleanUserId = normalizeUserId(params.userId);
  const email = userIdToAuthEmail(cleanUserId);

  const cred = await signInWithEmailAndPassword(auth, email, params.password);
  await cred.user.getIdToken(false).catch(() => {});
  return {
    user: cred.user,
    userId: cleanUserId,
    email,
    displayName: cred.user.displayName || cleanUserId,
  };
}

/**
 * Creates a real, loginable non-Gmail User ID + Password account from the Admin Portal
 * using a short-lived secondary Firebase App so the currently logged-in Admin is NEVER signed out.
 * Writes `/users/{newUid}` under the new user's own auth context (strictly satisfying `isOwner(userId)`).
 */
export async function createManagedUserIdAccountByAdmin(params: {
  fullName: string;
  userId: string;
  password: string;
  accountType: CloudAccountType;
  activeGrade?: number;
  preferredLanguage?: 'ne' | 'en' | 'ur';
}): Promise<UserIdAuthOutcome & { profileSaved: boolean; profileError?: string }> {
  const cleanName = clampString(params.fullName, 120, '');
  if (cleanName.length < 2) {
    throw new Error('INVALID_FULL_NAME');
  }
  const cleanUserId = normalizeUserId(params.userId);
  const email = userIdToAuthEmail(cleanUserId);
  if (!params.password || params.password.length < 6) {
    throw new Error('WEAK_PASSWORD');
  }

  const appName = `admin_user_creator_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const secondaryApp = initializeApp(firebaseConfig, appName);
  const secondaryAuth = getAuth(secondaryApp);
  const secondaryDb = getFirestore(secondaryApp, firebaseConfig.firestoreDatabaseId);

  try {
    const cred = await createUserWithEmailAndPassword(secondaryAuth, email, params.password);
    await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
    await cred.user.getIdToken(true).catch(() => {});

    const uid = cred.user.uid;
    const safeGrade = clampInt(params.activeGrade ?? 1, 1, 10);
    const safeLang = sanitizeLanguage(params.preferredLanguage);
    const safeType = sanitizeAccountType(params.accountType);

    let profileSaved = false;
    let profileError: string | undefined;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        await setDoc(doc(secondaryDb, 'users', uid), {
          ownerId: uid,
          email: clampString(email, 254),
          displayName: cleanName,
          studentName: cleanName,
          activeGrade: safeGrade,
          preferredLanguage: safeLang,
          themeMode: 'system',
          dailyGoalMinutes: 45,
          stars: 0,
          streakDays: 0,
          accountType: safeType,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        profileSaved = true;
        profileError = undefined;
        break;
      } catch (err) {
        profileError = err instanceof Error ? err.message : String(err);
        if (attempt === 0) {
          await cred.user.getIdToken(true).catch(() => {});
          await new Promise((r) => setTimeout(r, 350));
        }
      }
    }

    return {
      user: cred.user,
      userId: cleanUserId,
      email,
      displayName: cleanName,
      profileSaved,
      profileError,
    };
  } finally {
    await signOut(secondaryAuth).catch(() => {});
    await deleteApp(secondaryApp).catch(() => {});
  }
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export function subscribeFirebaseAuth(
  callback: (user: FirebaseUser | null) => void
): () => void {
  return onAuthStateChanged(auth, callback);
}

// Per-UID in-flight deduplication prevents concurrent create/setDoc races
// when onAuthStateChanged and loginWithGmail fire back-to-back on sign-in.
const inFlightProfileSyncs = new Map<string, Promise<CloudUserProfile | null>>();

/**
 * Atomically ensures the signed-in Google user has a validated `/users/{uid}` document
 * in Firestore and returns its latest cloud values. Gracefully returns null when offline.
 */
export async function syncOrCreateCloudUserProfile(
  fbUser: FirebaseUser,
  defaults: {
    displayName?: string;
    studentName: string;
    activeGrade: number;
    preferredLanguage: 'ne' | 'en' | 'ur';
    themeMode: 'system' | 'light' | 'dark';
    dailyGoalMinutes: number;
    stars: number;
    streakDays: number;
    accountType: CloudAccountType;
  }
): Promise<CloudUserProfile | null> {
  const resolvedEmail = resolveFirebaseUserEmail(fbUser);
  const allowedEmail = Boolean(fbUser.emailVerified || isUserIdAuthEmail(resolvedEmail));
  if (!fbUser.uid || !resolvedEmail || !allowedEmail) return null;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;

  const uid = fbUser.uid;
  const existingInFlight = inFlightProfileSyncs.get(uid);
  if (existingInFlight) {
    return existingInFlight;
  }

  const run = (async (): Promise<CloudUserProfile | null> => {
    const userPath = `users/${uid}`;
    const userRef = doc(db, 'users', uid);

    const safeLang = sanitizeLanguage(defaults.preferredLanguage);
    const safeTheme = sanitizeTheme(defaults.themeMode);
    const safeAccountType = sanitizeAccountType(defaults.accountType);
    const safeDisplayName = clampString(
      defaults.displayName || fbUser.displayName || formatAccountIdentifier(resolvedEmail).split('@')[0],
      120,
      'User'
    );
    const safeStudentName = clampString(defaults.studentName, 120, safeDisplayName);
    const safeGrade = clampInt(defaults.activeGrade, 1, 10);
    const safeGoal = clampInt(defaults.dailyGoalMinutes, 5, 300);
    const safeStars = clampInt(defaults.stars, 0, 1000000);
    const safeStreak = clampInt(defaults.streakDays, 0, 3650);
    const safePhoto = fbUser.photoURL ? clampString(fbUser.photoURL, 512) : '';

    try {
      return await runTransaction(db, async (tx) => {
        const snap = await tx.get(userRef);
        if (snap.exists()) {
          const data = snap.data() as Partial<CloudUserProfile>;
          return {
            ownerId: uid,
            email: resolvedEmail,
            displayName: clampString(data.displayName || fbUser.displayName, 120, 'Student'),
            photoURL: data.photoURL || fbUser.photoURL || undefined,
            studentName: clampString(data.studentName, 120, safeStudentName),
            activeGrade: clampInt(data.activeGrade ?? safeGrade, 1, 10),
            preferredLanguage: sanitizeLanguage(data.preferredLanguage),
            themeMode: sanitizeTheme(data.themeMode),
            dailyGoalMinutes: clampInt(data.dailyGoalMinutes ?? safeGoal, 5, 300),
            stars: clampInt(data.stars ?? safeStars, 0, 1000000),
            streakDays: clampInt(data.streakDays ?? safeStreak, 0, 3650),
            accountType: sanitizeAccountType(data.accountType),
          };
        }

        const newDoc: Record<string, unknown> = {
          ownerId: uid,
          email: clampString(resolvedEmail, 254),
          displayName: safeDisplayName,
          studentName: safeStudentName,
          activeGrade: safeGrade,
          preferredLanguage: safeLang,
          themeMode: safeTheme,
          dailyGoalMinutes: safeGoal,
          stars: safeStars,
          streakDays: safeStreak,
          accountType: safeAccountType,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        if (safePhoto) {
          newDoc.photoURL = safePhoto;
        }

        tx.set(userRef, newDoc);

        return {
          ownerId: uid,
          email: resolvedEmail,
          displayName: safeDisplayName,
          photoURL: safePhoto || undefined,
          studentName: safeStudentName,
          activeGrade: safeGrade,
          preferredLanguage: safeLang,
          themeMode: safeTheme,
          dailyGoalMinutes: safeGoal,
          stars: safeStars,
          streakDays: safeStreak,
          accountType: safeAccountType,
        };
      });
    } catch (error) {
      if (error instanceof Error && error.message.toLowerCase().includes('offline')) {
        return null;
      }
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }
  })();

  inFlightProfileSyncs.set(uid, run);
  try {
    return await run;
  } finally {
    if (inFlightProfileSyncs.get(uid) === run) {
      inFlightProfileSyncs.delete(uid);
    }
  }
}

export async function updateCloudUserProfile(
  updates: Partial<
    Pick<
      CloudUserProfile,
      | 'displayName'
      | 'studentName'
      | 'activeGrade'
      | 'preferredLanguage'
      | 'themeMode'
      | 'dailyGoalMinutes'
      | 'stars'
      | 'streakDays'
      | 'accountType'
    >
  >
): Promise<void> {
  const fbUser = auth.currentUser;
  if (!canUseCloudSync(fbUser)) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.displayName !== undefined) payload.displayName = clampString(updates.displayName, 120, 'User');
  if (updates.studentName !== undefined) payload.studentName = clampString(updates.studentName, 120, 'Student');
  if (updates.activeGrade !== undefined) payload.activeGrade = clampInt(updates.activeGrade, 1, 10);
  if (updates.preferredLanguage !== undefined) payload.preferredLanguage = sanitizeLanguage(updates.preferredLanguage);
  if (updates.themeMode !== undefined) payload.themeMode = sanitizeTheme(updates.themeMode);
  if (updates.dailyGoalMinutes !== undefined) payload.dailyGoalMinutes = clampInt(updates.dailyGoalMinutes, 5, 300);
  if (updates.stars !== undefined) payload.stars = clampInt(updates.stars, 0, 1000000);
  if (updates.streakDays !== undefined) payload.streakDays = clampInt(updates.streakDays, 0, 3650);
  if (updates.accountType !== undefined) payload.accountType = sanitizeAccountType(updates.accountType);

  const userPath = `users/${fbUser.uid}`;
  try {
    await updateDoc(doc(db, 'users', fbUser.uid), payload);
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('offline')) return;
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function syncCloudReadingProgress(params: {
  bookId: string;
  bookTitle: string;
  subjectName: string;
  lastPage: number;
  totalPages: number;
  totalReadingMinutes: number;
  bookmarksCount: number;
}): Promise<void> {
  const fbUser = auth.currentUser;
  if (!canUseCloudSync(fbUser)) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  const uid = fbUser.uid;
  const progressId = sanitizeDocId(params.bookId, 'book');
  const path = `users/${uid}/readingProgress/${progressId}`;
  const ref = doc(db, 'users', uid, 'readingProgress', progressId);

  try {
    await runTransaction(db, async (tx) => {
      const existingSnap = await tx.get(ref);
      const bookTitle = clampString(params.bookTitle, 200, 'Textbook');
      const subjectName = clampString(params.subjectName, 100, 'Subject');
      const lastPage = clampInt(params.lastPage, 1, 5000);
      const totalPages = clampInt(Math.max(params.totalPages, params.lastPage), 1, 5000);
      const totalReadingMinutes = clampInt(params.totalReadingMinutes, 0, 100000);
      const bookmarksCount = clampInt(params.bookmarksCount, 0, 500);

      if (existingSnap.exists()) {
        tx.update(ref, {
          bookTitle,
          subjectName,
          lastPage,
          totalPages,
          totalReadingMinutes,
          bookmarksCount,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(ref, {
          ownerId: uid,
          bookId: progressId,
          bookTitle,
          subjectName,
          lastPage,
          totalPages,
          totalReadingMinutes,
          bookmarksCount,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('offline')) return;
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncCloudStudySession(params: {
  sessionId: string;
  subjectName: string;
  activityType: 'reading' | 'ai_teacher' | 'practice_qa' | 'exam' | 'homework' | 'science_lab' | 'computer_lab' | 'quran';
  durationMinutes: number;
  dateKey: string;
  summary: string;
}): Promise<void> {
  const fbUser = auth.currentUser;
  if (!canUseCloudSync(fbUser)) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  const uid = fbUser.uid;
  const sid = sanitizeDocId(params.sessionId, 'session');
  const path = `users/${uid}/studySessions/${sid}`;
  const validDate = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(params.dateKey)
    ? params.dateKey
    : new Date().toISOString().slice(0, 10);

  try {
    await setDoc(doc(db, 'users', uid, 'studySessions', sid), {
      ownerId: uid,
      subjectName: clampString(params.subjectName, 100, 'Study'),
      activityType: params.activityType,
      durationMinutes: clampInt(params.durationMinutes, 1, 600),
      dateKey: validDate,
      summary: clampString(params.summary, 300, 'Study session'),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('offline')) return;
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadCloudScienceProgress(): Promise<Record<string, CloudScienceProgress>> {
  const fbUser = auth.currentUser;
  if (!canUseCloudSync(fbUser)) return {};
  if (typeof navigator !== 'undefined' && !navigator.onLine) return {};

  const uid = fbUser.uid;
  const colPath = `users/${uid}/scienceProgress`;
  try {
    const q = query(
      collection(db, 'users', uid, 'scienceProgress'),
      where('ownerId', '==', uid),
      limit(60)
    );
    const snap = await getDocs(q);
    const map: Record<string, CloudScienceProgress> = {};
    snap.forEach((docSnap) => {
      map[docSnap.id] = docSnap.data() as CloudScienceProgress;
    });
    return map;
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('offline')) return {};
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function saveCloudScienceProgress(
  topicId: string,
  payload: Omit<CloudScienceProgress, 'ownerId'>
): Promise<void> {
  const fbUser = auth.currentUser;
  if (!canUseCloudSync(fbUser)) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  const uid = fbUser.uid;
  const safeId = sanitizeDocId(topicId, 'sci');
  const path = `users/${uid}/scienceProgress/${safeId}`;
  const ref = doc(db, 'users', uid, 'scienceProgress', safeId);
  const quizTotal = clampInt(payload.quizTotal, 0, 100);
  const quizScore = clampInt(payload.quizScore, 0, quizTotal);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const topicTitle = clampString(payload.topicTitle, 160, 'Science Topic');
      const experimentDone = Boolean(payload.experimentDone);

      if (snap.exists()) {
        tx.update(ref, {
          topicTitle,
          experimentDone,
          quizScore,
          quizTotal,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(ref, {
          ownerId: uid,
          grade: clampInt(payload.grade, 1, 10),
          branch: payload.branch,
          topicTitle,
          experimentDone,
          quizScore,
          quizTotal,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('offline')) return;
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function sanitizeChildLoginId(raw: string, fallback = 'child'): string {
  const cleaned = (raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 40);
  if (cleaned.length >= 2) return cleaned;
  return `${fallback}_${Math.floor(100 + Math.random() * 900)}`;
}

export async function loadCloudChildren(): Promise<CloudChildProfile[]> {
  const fbUser = auth.currentUser;
  if (!canUseCloudSync(fbUser)) return [];
  if (typeof navigator !== 'undefined' && !navigator.onLine) return [];

  const uid = fbUser.uid;
  const colPath = `users/${uid}/children`;
  try {
    const colRef = collection(db, 'users', uid, 'children');
    const snap = await getDocs(
      query(colRef, where('ownerId', '==', uid), limit(50))
    );
    const list: CloudChildProfile[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as CloudChildProfile;
      if (data.ownerId === uid) {
        list.push({
          ...data,
          id: docSnap.id,
        });
      }
    });
    return list;
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('offline')) return [];
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function loadCloudReadingProgress(): Promise<CloudReadingProgressRecord[]> {
  const fbUser = auth.currentUser;
  if (!canUseCloudSync(fbUser)) return [];
  if (typeof navigator !== 'undefined' && !navigator.onLine) return [];

  const uid = fbUser.uid;
  const colPath = `users/${uid}/readingProgress`;
  try {
    const colRef = collection(db, 'users', uid, 'readingProgress');
    const snap = await getDocs(
      query(colRef, where('ownerId', '==', uid), limit(100))
    );
    const list: CloudReadingProgressRecord[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as CloudReadingProgressRecord;
      if (data.ownerId === uid) {
        list.push({ ...data, id: docSnap.id });
      }
    });
    return list;
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('offline')) return [];
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function loadCloudStudySessions(): Promise<CloudStudySessionRecord[]> {
  const fbUser = auth.currentUser;
  if (!canUseCloudSync(fbUser)) return [];
  if (typeof navigator !== 'undefined' && !navigator.onLine) return [];

  const uid = fbUser.uid;
  const colPath = `users/${uid}/studySessions`;
  try {
    const colRef = collection(db, 'users', uid, 'studySessions');
    const snap = await getDocs(
      query(colRef, where('ownerId', '==', uid), limit(100))
    );
    const list: CloudStudySessionRecord[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as CloudStudySessionRecord;
      if (data.ownerId === uid) {
        list.push({ ...data, id: docSnap.id });
      }
    });
    return list;
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('offline')) return [];
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function saveCloudChild(
  childId: string,
  payload: Omit<CloudChildProfile, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const fbUser = auth.currentUser;
  if (!canUseCloudSync(fbUser)) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  const uid = fbUser.uid;
  const safeId = sanitizeDocId(childId, 'child');
  const path = `users/${uid}/children/${safeId}`;
  const ref = doc(db, 'users', uid, 'children', safeId);

  const safeName = clampString(payload.name, 80, 'Student');
  const safeLoginId = sanitizeChildLoginId(payload.loginId, 'student');
  const safeGrade = clampInt(payload.gradeNumber, 1, 10);
  const safeYear = clampString(payload.academicYear, 40, '2083 BS (2026-2027)');
  const safeGoal = clampInt(payload.dailyGoalMinutes, 5, 360);
  const safePassHash = clampString(payload.passcodeHash, 256, '');
  const safeAvatar = clampString(payload.avatarColor || 'emerald', 32, 'emerald');

  if (!safePassHash) return;

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists()) {
        tx.update(ref, {
          name: safeName,
          loginId: safeLoginId,
          gradeNumber: safeGrade,
          academicYear: safeYear,
          dailyGoalMinutes: safeGoal,
          passcodeHash: safePassHash,
          avatarColor: safeAvatar,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(ref, {
          ownerId: uid,
          name: safeName,
          loginId: safeLoginId,
          gradeNumber: safeGrade,
          academicYear: safeYear,
          dailyGoalMinutes: safeGoal,
          passcodeHash: safePassHash,
          avatarColor: safeAvatar,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('offline')) return;
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudChild(childId: string): Promise<void> {
  const fbUser = auth.currentUser;
  if (!canUseCloudSync(fbUser)) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  const uid = fbUser.uid;
  const safeId = sanitizeDocId(childId, 'child');
  const path = `users/${uid}/children/${safeId}`;
  const ref = doc(db, 'users', uid, 'children', safeId);

  try {
    await deleteDoc(ref);
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('offline')) return;
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =============================================================================
// SUPER ADMIN & SECURITY SYSTEM — CLOUD FIRESTORE HELPERS
// =============================================================================

export async function getFirebaseIdToken(forceRefresh = false): Promise<string | null> {
  const fbUser = auth.currentUser;
  if (!fbUser) return null;
  try {
    return await fbUser.getIdToken(forceRefresh);
  } catch {
    return null;
  }
}

export interface CloudUserDirectoryEntry {
  uid: string;
  email: string;
  displayName: string;
  studentName: string;
  activeGrade: number;
  accountType: CloudAccountType;
  stars: number;
  streakDays: number;
  childrenCount: number;
  children: Array<{
    id: string;
    name: string;
    loginId: string;
    gradeNumber: number;
    academicYear: string;
  }>;
}

/**
 * Fetches real Parent & Student accounts from Firestore for Super Admin / permitted Admin dashboards.
 * Strictly guarded by Firestore Security Rules (`hasAdminPermission('manageUsers')`).
 */
export async function fetchAllCloudUsersForAdmin(): Promise<{
  users: CloudUserDirectoryEntry[];
  totalParents: number;
  totalStudents: number;
}> {
  const fbUser = auth.currentUser;
  if (!canUseCloudSync(fbUser)) return { users: [], totalParents: 0, totalStudents: 0 };
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { users: [], totalParents: 0, totalStudents: 0 };
  }

  try {
    const usersSnap = await getDocs(query(collection(db, 'users'), limit(150)));
    const entries: CloudUserDirectoryEntry[] = [];
    let totalParents = 0;
    let totalStudents = 0;

    for (const userDoc of usersSnap.docs) {
      const data = userDoc.data() as Partial<CloudUserProfile>;
      const uid = userDoc.id;
      const children: CloudUserDirectoryEntry['children'] = [];

      try {
        const childSnap = await getDocs(query(collection(db, 'users', uid, 'children'), limit(25)));
        childSnap.forEach((cDoc) => {
          const cData = cDoc.data() as Partial<CloudChildProfile>;
          children.push({
            id: cDoc.id,
            name: String(cData.name || 'Student'),
            loginId: String(cData.loginId || cDoc.id),
            gradeNumber: typeof cData.gradeNumber === 'number' ? cData.gradeNumber : 1,
            academicYear: String(cData.academicYear || ''),
          });
        });
      } catch {
        // continue if subcollection empty or unavailable
      }

      const accountType: CloudAccountType = sanitizeAccountType(data.accountType);
      if (accountType === 'parent' || children.length > 0) {
        totalParents += 1;
      }
      if (children.length > 0) {
        totalStudents += children.length;
      } else if (accountType === 'student') {
        totalStudents += 1;
      }

      entries.push({
        uid,
        email: String(data.email || ''),
        displayName: String(data.displayName || 'User'),
        studentName: String(data.studentName || ''),
        activeGrade: typeof data.activeGrade === 'number' ? data.activeGrade : 1,
        accountType,
        stars: typeof data.stars === 'number' ? data.stars : 0,
        streakDays: typeof data.streakDays === 'number' ? data.streakDays : 0,
        childrenCount: children.length,
        children,
      });
    }

    return { users: entries, totalParents, totalStudents };
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('offline')) {
      return { users: [], totalParents: 0, totalStudents: 0 };
    }
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export interface CloudAdminRecord {
  id: string;
  uid?: string;
  email: string;
  name: string;
  role: 'admin';
  status: 'pending' | 'active' | 'suspended' | 'blocked';
  permissions: {
    manageUsers: boolean;
    manageBooks: boolean;
    manageClasses: boolean;
    manageIslamic: boolean;
    manageComputer: boolean;
    manageDigitalTeacher: boolean;
    viewAuditLogs: boolean;
    manageSecurity: boolean;
    manageSettings: boolean;
  };
  createdBy: string;
  loginCount: number;
  createdAt: number;
  updatedAt: number;
  lastLoginAt?: number;
}

function toMillis(val: unknown): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis?: unknown }).toMillis === 'function') {
    try {
      return Number((val as { toMillis: () => number }).toMillis());
    } catch {
      return Date.now();
    }
  }
  return Date.now();
}

/**
 * Loads Normal Admin records stored in Firestore `/admins` for the verified Super Admin.
 * Strictly guarded by Firestore Rules (`allow list: if isSuperAdmin()`).
 */
export async function fetchAllCloudAdminsForAdmin(): Promise<CloudAdminRecord[]> {
  const fbUser = auth.currentUser;
  if (!canUseCloudSync(fbUser)) return [];
  if (typeof navigator !== 'undefined' && !navigator.onLine) return [];

  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(100)));
    const list: CloudAdminRecord[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as Record<string, unknown>;
      const email = String(data.email || '').trim().toLowerCase();
      if (!email) return;
      const perms = (data.permissions || {}) as Record<string, unknown>;
      list.push({
        id: docSnap.id,
        uid: typeof data.uid === 'string' ? data.uid : undefined,
        email,
        name: String(data.name || 'Admin'),
        role: 'admin',
        status:
          data.status === 'pending' || data.status === 'suspended' || data.status === 'blocked'
            ? data.status
            : 'active',
        permissions: {
          manageUsers: Boolean(perms.manageUsers),
          manageBooks: Boolean(perms.manageBooks),
          manageClasses: Boolean(perms.manageClasses),
          manageIslamic: Boolean(perms.manageIslamic),
          manageComputer: Boolean(perms.manageComputer),
          manageDigitalTeacher: Boolean(perms.manageDigitalTeacher),
          viewAuditLogs: Boolean(perms.viewAuditLogs),
          manageSecurity: Boolean(perms.manageSecurity),
          manageSettings: Boolean(perms.manageSettings),
        },
        createdBy: String(data.createdBy || 'owner'),
        loginCount: typeof data.loginCount === 'number' ? data.loginCount : 0,
        createdAt: toMillis(data.createdAt),
        updatedAt: toMillis(data.updatedAt),
        lastLoginAt: data.lastLoginAt ? toMillis(data.lastLoginAt) : undefined,
      });
    });
    return list;
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('offline')) {
      return [];
    }
    handleFirestoreError(error, OperationType.LIST, 'admins');
  }
}

export async function syncAdminRecordToFirestore(admin: {
  id: string;
  uid?: string;
  email: string;
  name: string;
  status: 'pending' | 'active' | 'suspended' | 'blocked';
  permissions: {
    manageUsers: boolean;
    manageBooks: boolean;
    manageClasses: boolean;
    manageIslamic: boolean;
    manageComputer: boolean;
    manageDigitalTeacher: boolean;
    viewAuditLogs: boolean;
    manageSecurity: boolean;
    manageSettings: boolean;
  };
  createdBy: string;
  loginCount: number;
}): Promise<void> {
  const fbUser = auth.currentUser;
  if (!canUseCloudSync(fbUser)) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  const docId = sanitizeDocId(admin.uid || admin.id, 'adm');
  const path = `admins/${docId}`;
  const ref = doc(db, 'admins', docId);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const base = {
        ...(admin.uid ? { uid: clampString(admin.uid, 128) } : {}),
        name: clampString(admin.name, 120, 'Admin'),
        status: admin.status,
        permissions: {
          manageUsers: Boolean(admin.permissions.manageUsers),
          manageBooks: Boolean(admin.permissions.manageBooks),
          manageClasses: Boolean(admin.permissions.manageClasses),
          manageIslamic: Boolean(admin.permissions.manageIslamic),
          manageComputer: Boolean(admin.permissions.manageComputer),
          manageDigitalTeacher: Boolean(admin.permissions.manageDigitalTeacher),
          viewAuditLogs: Boolean(admin.permissions.viewAuditLogs),
          manageSecurity: Boolean(admin.permissions.manageSecurity),
          manageSettings: Boolean(admin.permissions.manageSettings),
        },
        loginCount: clampInt(admin.loginCount || 0, 0, 1000000),
        updatedAt: serverTimestamp(),
      };
      if (snap.exists()) {
        tx.update(ref, base);
      } else {
        tx.set(ref, {
          ...base,
          email: clampString(admin.email.toLowerCase(), 254),
          role: 'admin',
          createdBy: clampString(admin.createdBy, 254, fbUser.email || 'owner'),
          createdAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('offline')) return;
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudAdminRecord(adminIdOrUid: string): Promise<void> {
  const fbUser = auth.currentUser;
  if (!canUseCloudSync(fbUser)) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  const docId = sanitizeDocId(adminIdOrUid, 'adm');
  const path = `admins/${docId}`;
  try {
    await deleteDoc(doc(db, 'admins', docId));
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('offline')) return;
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function appendCloudSecurityAuditLog(entry: {
  actorRole: 'super_admin' | 'admin' | 'parent' | 'student' | 'anonymous';
  eventType: string;
  action: string;
  outcome: 'success' | 'blocked' | 'failed';
  targetEmail?: string;
  details: string;
}): Promise<void> {
  const fbUser = auth.currentUser;
  if (!canUseCloudSync(fbUser)) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  const email = resolveFirebaseUserEmail(fbUser);
  if (!email) return;

  const logId = sanitizeDocId(`log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, 'log');
  const path = `securityAuditLogs/${logId}`;
  try {
    await setDoc(doc(db, 'securityAuditLogs', logId), {
      actorUid: fbUser.uid,
      actorEmail: clampString(email.toLowerCase(), 254),
      actorRole: entry.actorRole,
      eventType: clampString(entry.eventType, 80, 'security_event'),
      action: clampString(entry.action, 180, 'Security action'),
      outcome: entry.outcome,
      ...(entry.targetEmail ? { targetEmail: clampString(entry.targetEmail.toLowerCase(), 254) } : {}),
      details: clampString(entry.details, 400, 'Recorded event'),
      createdAt: serverTimestamp(),
    });
  } catch {
    // non-fatal cloud mirror
  }
}

export async function syncBlockedAccountToFirestore(record: {
  id: string;
  uid?: string;
  email: string;
  reason: string;
  blockedBy: string;
  active: boolean;
}): Promise<void> {
  const fbUser = auth.currentUser;
  if (!canUseCloudSync(fbUser)) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  const docId = sanitizeDocId(record.uid || record.id, 'blk');
  const path = `blockedAccounts/${docId}`;
  const ref = doc(db, 'blockedAccounts', docId);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists()) {
        tx.update(ref, {
          ...(record.uid ? { uid: clampString(record.uid, 128) } : {}),
          reason: clampString(record.reason, 240, 'Blocked by administrator'),
          blockedBy: clampString(record.blockedBy, 254),
          active: Boolean(record.active),
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(ref, {
          email: clampString(record.email.toLowerCase(), 254),
          ...(record.uid ? { uid: clampString(record.uid, 128) } : {}),
          reason: clampString(record.reason, 240, 'Blocked by administrator'),
          blockedBy: clampString(record.blockedBy, 254),
          active: Boolean(record.active),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('offline')) return;
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCloudPlatformSettings(settings: {
  allowStudentRegistration: boolean;
  allowParentRegistration: boolean;
  requireEmailVerification: boolean;
  maxFailedLoginAttempts: number;
  lockoutDurationMinutes: number;
  minPasswordLength: number;
  requireStrongPasswordSymbol: boolean;
  maintenanceMode: boolean;
  updatedBy: string;
}): Promise<void> {
  const fbUser = auth.currentUser;
  if (!canUseCloudSync(fbUser)) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  const path = 'platformSettings/global';
  try {
    await setDoc(doc(db, 'platformSettings', 'global'), {
      allowStudentRegistration: Boolean(settings.allowStudentRegistration),
      allowParentRegistration: Boolean(settings.allowParentRegistration),
      requireEmailVerification: Boolean(settings.requireEmailVerification),
      maxFailedLoginAttempts: clampInt(settings.maxFailedLoginAttempts, 3, 10),
      lockoutDurationMinutes: clampInt(settings.lockoutDurationMinutes, 5, 120),
      minPasswordLength: clampInt(settings.minPasswordLength, 8, 20),
      requireStrongPasswordSymbol: Boolean(settings.requireStrongPasswordSymbol),
      maintenanceMode: Boolean(settings.maintenanceMode),
      updatedBy: clampString(settings.updatedBy, 254, fbUser.email || 'owner'),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('offline')) return;
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}


