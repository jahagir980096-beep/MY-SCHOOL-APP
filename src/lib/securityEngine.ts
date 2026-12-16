import { dbGetById as dbGet, dbPut, hashPin as legacyHashPin } from './localDb';
import type {
  PermissionAction,
  SecurityAuditEvent,
  SecurityAuditEventType,
  SecurityLockoutState,
  UserRole,
} from '../types';

export const PARENT_LOCK_MESSAGE_NE = 'यो सुविधा प्रयोग गर्न अभिभावकको अनुमति आवश्यक छ।';
export const PARENT_LOCK_MESSAGE_EN = 'Parent permission is required to use this feature.';

export const SECURITY_RECOVERY_QUESTIONS: Array<{ id: string; ne: string; en: string }> = [
  {
    id: 'child_birth_city',
    ne: 'तपाईंको बच्चा जन्मिएको सहर वा जिल्ला कुन हो?',
    en: 'In which city or district was your child born?',
  },
  {
    id: 'mother_maiden',
    ne: 'तपाईंको आमाको पहिलो नाम के हो?',
    en: "What is your mother's first name?",
  },
  {
    id: 'first_school',
    ne: 'तपाईं पढेको पहिलो विद्यालयको नाम के हो?',
    en: 'What was the name of your first school?',
  },
  {
    id: 'favorite_place_nepal',
    ne: 'नेपालमा तपाईंलाई सबैभन्दा मनपर्ने ठाउँ कुन हो?',
    en: 'What is your favorite place in Nepal?',
  },
];

// Explicit forbidden weak credentials — zero dummy/default passwords or PINs allowed
const FORBIDDEN_PASSWORDS = new Set([
  '1234',
  '12345',
  '123456',
  '1234567',
  '12345678',
  '123456789',
  '1234567890',
  '0000',
  '000000',
  '00000000',
  '1111',
  '111111',
  '11111111',
  'admin',
  'admin123',
  'admin1234',
  'parent',
  'parent123',
  'parent1234',
  'demo',
  'demo123',
  'demo1234',
  'test',
  'test123',
  'test1234',
  'password',
  'password1',
  'password123',
  'qwerty',
  'qwerty123',
  'school',
  'school123',
  'nepal123',
  'welcome1',
  'welcome123',
  'letmein1',
  'abc12345',
]);

const FORBIDDEN_PINS = new Set([
  '1234',
  '0000',
  '1111',
  '2222',
  '3333',
  '4444',
  '5555',
  '6666',
  '7777',
  '8888',
  '9999',
  '123456',
  '654321',
  '012345',
  '543210',
  '234567',
  '765432',
  '345678',
  '876543',
  '456789',
  '987654',
  '000000',
  '111111',
  '222222',
  '333333',
  '444444',
  '555555',
  '666666',
  '777777',
  '888888',
  '999999',
  '121212',
  '212121',
  '112233',
  '332211',
  '123123',
  '321321',
  '101010',
  '010101',
  '000123',
  '123000',
  '102030',
  '111222',
  '222333',
  '696969',
  '147258',
  '258369',
  '159357',
  '789456',
  '123321',
]);

export interface CredentialValidationResult {
  valid: boolean;
  score: 0 | 1 | 2 | 3 | 4;
  level: 'weak' | 'fair' | 'good' | 'strong';
  errors: string[];
  errorsNe: string[];
}

export function validateStrongPassword(
  rawPassword: string,
  parentName?: string
): CredentialValidationResult {
  const password = rawPassword.trim();
  const lower = password.toLowerCase();
  const errors: string[] = [];
  const errorsNe: string[] = [];

  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long.');
    errorsNe.push('पासवर्ड कम्तीमा ८ अक्षरको हुनुपर्छ।');
  }
  if (!/[A-Za-z]/.test(password)) {
    errors.push('Include at least one letter (A-Z or a-z).');
    errorsNe.push('कम्तीमा एउटा अंग्रेजी अक्षर (A-Z / a-z) समावेश गर्नुहोस्।');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('Include at least one number (0-9).');
    errorsNe.push('कम्तीमा एउटा अंक (0-9) समावेश गर्नुहोस्।');
  }
  if (FORBIDDEN_PASSWORDS.has(lower) || /^(admin|parent|demo|test|password|qwerty)\d*$/i.test(lower)) {
    errors.push('Common or dummy passwords (like admin123, parent123, demo123, test123) are not allowed.');
    errorsNe.push('कमजोर वा सामान्य पासवर्ड (जस्तै admin123, parent123, demo123, test123) प्रयोग गर्न मिल्दैन।');
  }
  if (/^(.)\1+$/.test(password)) {
    errors.push('Password cannot repeat a single character.');
    errorsNe.push('एउटै अक्षर बारम्बार दोहोर्‍याएर पासवर्ड बनाउन मिल्दैन।');
  }
  if (parentName && parentName.trim().length >= 3) {
    const cleanName = parentName.trim().toLowerCase().replace(/\s+/g, '');
    if (cleanName.length >= 3 && lower === cleanName) {
      errors.push('Password cannot be the same as your name.');
      errorsNe.push('पासवर्ड तपाईंको नामजस्तै हुन मिल्दैन।');
    }
  }

  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;

  const valid = errors.length === 0;
  const clampedScore = (valid ? Math.max(2, Math.min(4, score)) : Math.min(1, score)) as 0 | 1 | 2 | 3 | 4;
  const level: CredentialValidationResult['level'] = !valid
    ? 'weak'
    : clampedScore >= 4
      ? 'strong'
      : clampedScore === 3
        ? 'good'
        : 'fair';

  return { valid, score: clampedScore, level, errors, errorsNe };
}

function isSequentialDigits(pin: string): boolean {
  let asc = true;
  let desc = true;
  for (let i = 1; i < pin.length; i++) {
    const prev = pin.charCodeAt(i - 1);
    const curr = pin.charCodeAt(i);
    if (curr !== prev + 1) asc = false;
    if (curr !== prev - 1) desc = false;
  }
  return asc || desc;
}

function isRepeatingPattern(pin: string): boolean {
  // All same digit (000000), ABABAB (121212), ABCABC (123123), AABBCC (112233), AAABBB (111222)
  if (/^(\d)\1{5}$/.test(pin)) return true;
  if (/^(\d{2})\1{2}$/.test(pin)) return true;
  if (/^(\d{3})\1$/.test(pin)) return true;
  if (/^(\d)\1(\d)\2(\d)\3$/.test(pin)) return true;
  if (/^(\d)\1{2}(\d)\2{2}$/.test(pin)) return true;
  // Palindrome like 123321 or 456654
  if (pin === pin.split('').reverse().join('')) {
    const uniqueDigits = new Set(pin.split('')).size;
    if (uniqueDigits <= 3) return true;
  }
  return false;
}

export function validateStrongPin(rawPin: string, password?: string): CredentialValidationResult {
  const pin = rawPin.trim();
  const errors: string[] = [];
  const errorsNe: string[] = [];

  if (!/^\d{6}$/.test(pin)) {
    errors.push('Parent PIN must be exactly 6 numeric digits.');
    errorsNe.push('अभिभावक PIN ठ्याक्कै ६ अंकको (0-9) हुनुपर्छ।');
  } else {
    if (FORBIDDEN_PINS.has(pin)) {
      errors.push('This PIN is too common or weak (e.g., 123456, 000000, 111111, 654321). Choose a stronger 6-digit PIN.');
      errorsNe.push('यो PIN धेरै कमजोर वा सामान्य छ (जस्तै 123456, 000000, 111111)। बलियो ६ अंकको PIN राख्नुहोस्।');
    } else if (isSequentialDigits(pin)) {
      errors.push('Sequential digits (like 123456 or 654321) are not allowed.');
      errorsNe.push('क्रमबद्ध अंकहरू (जस्तै 123456 वा 654321) PIN मा राख्न मिल्दैन।');
    } else if (isRepeatingPattern(pin)) {
      errors.push('Repeated digit patterns (like 111111, 121212, 112233) are not allowed.');
      errorsNe.push('दोहोरिएका अंकहरू (जस्तै 111111, 121212, 112233) PIN मा राख्न मिल्दैन।');
    } else if (new Set(pin.split('')).size < 3) {
      errors.push('Use at least 3 different digits in your 6-digit PIN.');
      errorsNe.push('६ अंकको PIN मा कम्तीमा ३ फरक अंक प्रयोग गर्नुहोस्।');
    }

    if (password && password.trim()) {
      const cleanPass = password.trim();
      if (cleanPass === pin || cleanPass.includes(pin)) {
        errors.push('Parent PIN must be completely separate from your Login Password.');
        errorsNe.push('अभिभावक PIN र लगइन पासवर्ड अलग-अलग हुनुपर्छ।');
      }
    }
  }

  const valid = errors.length === 0;
  const uniqueCount = new Set(pin.split('')).size;
  const score = (!valid ? (pin.length > 0 ? 1 : 0) : uniqueCount >= 5 ? 4 : uniqueCount === 4 ? 3 : 2) as
    | 0
    | 1
    | 2
    | 3
    | 4;
  const level: CredentialValidationResult['level'] = !valid
    ? 'weak'
    : score >= 4
      ? 'strong'
      : score === 3
        ? 'good'
        : 'fair';

  return { valid, score, level, errors, errorsNe };
}

// ============================================================================
// STRONG CRYPTOGRAPHIC HASHING (PBKDF2-SHA256 + Salted Constant-Time Verify)
// ============================================================================

const PBKDF2_ITERATIONS = 100_000;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0;
  }
  return out;
}

function generateSaltBytes(length = 16): Uint8Array {
  const salt = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(salt);
  } else {
    for (let i = 0; i < length; i++) {
      salt[i] = Math.floor(Math.random() * 256);
    }
  }
  return salt;
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function derivePbkdf2Hex(secret: string, salt: Uint8Array, iterations: number): Promise<string | null> {
  if (typeof crypto === 'undefined' || !crypto.subtle) return null;
  try {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );
    const derived = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: salt.buffer as ArrayBuffer,
        iterations,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    );
    return bytesToHex(new Uint8Array(derived));
  } catch {
    return null;
  }
}

async function deriveIteratedSha256Fallback(secret: string, saltHex: string, rounds = 1500): Promise<string> {
  let acc = `${saltHex}::${secret}`;
  for (let i = 0; i < rounds; i++) {
    acc = await legacyHashPin(`${acc}::${saltHex}::${i}`);
  }
  return acc;
}

export async function hashSecretStrong(secret: string): Promise<string> {
  const normalized = secret.trim();
  const saltBytes = generateSaltBytes(16);
  const saltHex = bytesToHex(saltBytes);
  const pbkdf2Hex = await derivePbkdf2Hex(normalized, saltBytes, PBKDF2_ITERATIONS);
  if (pbkdf2Hex) {
    return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${saltHex}$${pbkdf2Hex}`;
  }
  const fallbackHex = await deriveIteratedSha256Fallback(normalized, saltHex, 1500);
  return `iter_sha256$1500$${saltHex}$${fallbackHex}`;
}

export async function verifySecretStrong(secret: string, storedHash?: string | null): Promise<boolean> {
  const normalized = secret.trim();
  if (!normalized || !storedHash || !storedHash.trim()) return false;
  const trimmedHash = storedHash.trim();

  if (trimmedHash.startsWith('pbkdf2_sha256$')) {
    const parts = trimmedHash.split('$');
    if (parts.length !== 4) return false;
    const iterations = Number.parseInt(parts[1], 10);
    const saltHex = parts[2];
    const expectedHex = parts[3];
    if (!Number.isFinite(iterations) || iterations < 1000 || !saltHex || !expectedHex) return false;
    const derived = await derivePbkdf2Hex(normalized, hexToBytes(saltHex), iterations);
    if (!derived) return false;
    return timingSafeHexEqual(derived, expectedHex);
  }

  if (trimmedHash.startsWith('iter_sha256$')) {
    const parts = trimmedHash.split('$');
    if (parts.length !== 4) return false;
    const rounds = Number.parseInt(parts[1], 10);
    const saltHex = parts[2];
    const expectedHex = parts[3];
    if (!Number.isFinite(rounds) || rounds < 100 || !saltHex || !expectedHex) return false;
    const derived = await deriveIteratedSha256Fallback(normalized, saltHex, rounds);
    return timingSafeHexEqual(derived, expectedHex);
  }

  // Backward compatibility for existing accounts created before PBKDF2 upgrade (never auto-resets existing users)
  const legacyCandidate = await legacyHashPin(normalized);
  return timingSafeHexEqual(legacyCandidate, trimmedHash);
}

export function generateRecoveryCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = generateSaltBytes(12);
  const chars = Array.from(bytes).map((b) => alphabet[b % alphabet.length]);
  return `MSS-${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8, 12).join('')}`;
}

export function normalizeRecoveryInput(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

// ============================================================================
// CENTRALIZED RBAC PERMISSION SYSTEM (CHILD LEARNING MODE vs PARENT CONTROL)
// ============================================================================

export const CHILD_ALLOWED_ACTIONS: ReadonlySet<PermissionAction> = new Set<PermissionAction>([
  'read_book',
  'study_lesson',
  'writing_practice',
  'take_quiz',
  'view_notes',
  'add_study_note',
  'view_progress',
  'use_digital_teacher',
]);

export const PARENT_ONLY_ACTIONS: ReadonlySet<PermissionAction> = new Set<PermissionAction>([
  'edit_student_profile',
  'delete_student_data',
  'change_parent_settings',
  'change_parent_pin',
  'change_parent_password',
  'delete_pdf_book',
  'replace_pdf_book',
  'delete_study_note',
  'delete_records',
  'delete_history',
  'create_backup',
  'delete_backup',
  'restore_backup',
  'install_zip_update',
  'install_exe_update',
  'rollback_update',
  'change_security_settings',
  'manage_classrooms',
  'archive_class',
  'promote_student',
  'manage_subjects',
  'manage_books',
  'convert_pdf_book',
  'approve_generated_content',
]);

export function canRolePerform(role: UserRole | null | undefined, action: PermissionAction): boolean {
  if (!role) return false;
  if (role === 'parent') return true;
  return CHILD_ALLOWED_ACTIONS.has(action);
}

export class ParentPermissionError extends Error {
  public readonly action: PermissionAction;
  public readonly messageNe: string;
  public readonly messageEn: string;

  constructor(action: PermissionAction) {
    super(PARENT_LOCK_MESSAGE_NE);
    this.name = 'ParentPermissionError';
    this.action = action;
    this.messageNe = PARENT_LOCK_MESSAGE_NE;
    this.messageEn = PARENT_LOCK_MESSAGE_EN;
  }
}

export function assertParentPermission(
  role: UserRole | null | undefined,
  action: PermissionAction
): void {
  if (!canRolePerform(role, action)) {
    throw new ParentPermissionError(action);
  }
}

// ============================================================================
// BRUTE-FORCE LOCKOUT & PERSISTENT SECURITY AUDIT LOGS (IndexedDB 'meta')
// ============================================================================

const LOCKOUT_META_KEY = 'security_lockout_v1';
const AUDIT_LOG_META_KEY = 'security_audit_logs_v1';
const MAX_AUDIT_LOGS = 200;

export const MAX_FAILED_ATTEMPTS_BEFORE_LOCK = 5;

const memoryLockoutFallback: SecurityLockoutState = {
  id: 'security_lockout_v1',
  failedAttempts: 0,
  lockedUntil: 0,
  lastFailedAt: 0,
};

let memoryAuditLogsFallback: SecurityAuditEvent[] = [];

export async function getLockoutState(): Promise<SecurityLockoutState> {
  try {
    const stored = await dbGet<SecurityLockoutState>('meta', LOCKOUT_META_KEY);
    if (stored && typeof stored.failedAttempts === 'number') {
      return stored;
    }
  } catch {
    // Fallback in non-IndexedDB environments (e.g., Node tests)
  }
  return { ...memoryLockoutFallback };
}

export async function getLockoutRemainingSeconds(): Promise<number> {
  const state = await getLockoutState();
  const remainingMs = state.lockedUntil - Date.now();
  return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
}

export async function recordFailedAuthAttempt(
  actorRole: UserRole | 'guest' = 'guest',
  reason = 'Invalid Parent credentials'
): Promise<{
  failedAttempts: number;
  lockedUntil: number;
  remainingSeconds: number;
  justLocked: boolean;
}> {
  const prev = await getLockoutState();
  const now = Date.now();
  // Reset counter if last failure was > 30 minutes ago and not currently locked
  const stale = prev.lastFailedAt > 0 && now - prev.lastFailedAt > 30 * 60 * 1000 && prev.lockedUntil <= now;
  const failedAttempts = (stale ? 0 : prev.failedAttempts) + 1;

  let lockedUntil = prev.lockedUntil;
  let justLocked = false;
  if (failedAttempts >= MAX_FAILED_ATTEMPTS_BEFORE_LOCK) {
    const lockDurationMs =
      failedAttempts >= 10
        ? 10 * 60 * 1000 // 10 min
        : failedAttempts >= 8
          ? 5 * 60 * 1000 // 5 min
          : 60 * 1000; // 60 sec
    lockedUntil = now + lockDurationMs;
    justLocked = true;
  }

  const next: SecurityLockoutState = {
    id: 'security_lockout_v1',
    failedAttempts,
    lockedUntil,
    lastFailedAt: now,
  };

  Object.assign(memoryLockoutFallback, next);
  try {
    await dbPut('meta', next);
  } catch {
    // ignore in non-IDB environment
  }

  if (justLocked) {
    await appendSecurityAuditLog({
      type: 'parent_lockout_triggered',
      actorRole,
      success: false,
      message: `${reason} — Temporary lockout triggered (${Math.ceil((lockedUntil - now) / 1000)}s) after ${failedAttempts} failed attempts.`,
    });
  }

  return {
    failedAttempts,
    lockedUntil,
    remainingSeconds: lockedUntil > now ? Math.ceil((lockedUntil - now) / 1000) : 0,
    justLocked,
  };
}

export async function clearLockoutState(): Promise<void> {
  const reset: SecurityLockoutState = {
    id: 'security_lockout_v1',
    failedAttempts: 0,
    lockedUntil: 0,
    lastFailedAt: 0,
  };
  Object.assign(memoryLockoutFallback, reset);
  try {
    await dbPut('meta', reset);
  } catch {
    // ignore
  }
}

interface StoredAuditLogRecord {
  id: typeof AUDIT_LOG_META_KEY;
  events: SecurityAuditEvent[];
  updatedAt: number;
}

export async function getSecurityAuditLogs(): Promise<SecurityAuditEvent[]> {
  try {
    const rec = await dbGet<StoredAuditLogRecord>('meta', AUDIT_LOG_META_KEY);
    if (rec && Array.isArray(rec.events)) {
      memoryAuditLogsFallback = rec.events;
      return rec.events;
    }
  } catch {
    // ignore
  }
  return [...memoryAuditLogsFallback];
}

export async function appendSecurityAuditLog(input: {
  type: SecurityAuditEventType;
  actorRole: UserRole | 'guest';
  action?: PermissionAction | string;
  success: boolean;
  message: string;
}): Promise<SecurityAuditEvent> {
  const event: SecurityAuditEvent = {
    id: `sec_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    timestamp: Date.now(),
    type: input.type,
    actorRole: input.actorRole,
    action: input.action,
    success: input.success,
    message: input.message.slice(0, 260),
  };

  const existing = await getSecurityAuditLogs();
  const next = [event, ...existing].slice(0, MAX_AUDIT_LOGS);
  memoryAuditLogsFallback = next;

  try {
    await dbPut('meta', {
      id: AUDIT_LOG_META_KEY,
      events: next,
      updatedAt: Date.now(),
    } satisfies StoredAuditLogRecord);
  } catch {
    // ignore
  }

  return event;
}
