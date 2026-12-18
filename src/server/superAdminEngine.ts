import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { atomicWriteFileWithSync } from './silentBackupEngine.ts';
import {
  DEFAULT_NORMAL_ADMIN_PERMISSIONS,
  FULL_SUPER_ADMIN_PERMISSIONS,
  type AdminAccountRecord,
  type AdminAccountStatus,
  type AdminPermissions,
  type BlockedAccountRecord,
  type LoginActivityRecord,
  type OnlineSessionInfo,
  type PlatformAuditEventType,
  type PlatformAuditLogEntry,
  type PlatformRole,
  type PlatformSecurityAndModuleSettings,
  type SuperAdminOverviewPayload,
} from '../types/superAdmin.ts';

// Official Google X.509 public certificates endpoint for Firebase ID Tokens (no IAM needed)
const GOOGLE_SECURETOKEN_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

const DEFAULT_FIREBASE_PROJECT_ID = 'intricate-hull-0kpm1';
const DEFAULT_SUPER_ADMIN_EMAIL = 'jahagir8525@gmail.com';
const MAX_AUDIT_LOGS = 600;
const MAX_LOGIN_ACTIVITY = 400;
const MAX_ADMIN_LOGIN_HISTORY = 40;
const ONLINE_SESSION_TTL_MS = 5 * 60 * 1000; // 5 minutes active heartbeat window

export interface VerifiedFirebaseTokenClaims {
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string;
  picture?: string;
  authTime?: number;
  issuedAt: number;
  expiresAt: number;
  signInProvider?: string;
}

interface CertCache {
  certs: Record<string, string>;
  expiresAt: number;
}

let certCache: CertCache | null = null;

function readFirebaseProjectId(): string {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as { projectId?: unknown };
      if (typeof parsed.projectId === 'string' && parsed.projectId.trim()) {
        return parsed.projectId.trim();
      }
    }
  } catch {
    // fallback below
  }
  return (process.env.FIREBASE_PROJECT_ID || DEFAULT_FIREBASE_PROJECT_ID).trim();
}

export function getConfiguredOwnerEmail(): string {
  const fromEnv = (process.env.SUPER_ADMIN_OWNER_EMAIL || '').trim().toLowerCase();
  if (fromEnv && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEnv)) {
    return fromEnv;
  }
  return DEFAULT_SUPER_ADMIN_EMAIL;
}

function base64UrlDecode(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, 'base64');
}

async function fetchGooglePublicCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && certCache && certCache.expiresAt > now) {
    return certCache.certs;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(GOOGLE_SECURETOKEN_CERTS_URL, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error('Unable to fetch authentication signing certificates.');
    }
    const certs = (await response.json()) as Record<string, string>;
    const cacheControl = response.headers.get('cache-control') || '';
    const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
    const maxAgeSec = maxAgeMatch ? Math.min(86400, Math.max(300, Number(maxAgeMatch[1]))) : 3600;
    certCache = {
      certs,
      expiresAt: now + maxAgeSec * 1000,
    };
    return certs;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Cryptographically verifies a Firebase Authentication ID Token (JWT RS256)
 * against Google's official X.509 public certificates without requiring IAM credentials.
 */
export async function verifyFirebaseIdToken(
  idToken: string
): Promise<{ ok: true; claims: VerifiedFirebaseTokenClaims } | { ok: false; error: string }> {
  const token = (idToken || '').trim();
  if (!token || token.length > 8192) {
    return { ok: false, error: 'Authentication token is missing or invalid.' };
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    return { ok: false, error: 'Malformed authentication token.' };
  }

  let header: { alg?: unknown; kid?: unknown };
  let payload: Record<string, unknown>;
  try {
    header = JSON.parse(base64UrlDecode(parts[0]).toString('utf-8')) as { alg?: unknown; kid?: unknown };
    payload = JSON.parse(base64UrlDecode(parts[1]).toString('utf-8')) as Record<string, unknown>;
  } catch {
    return { ok: false, error: 'Unable to parse authentication token.' };
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid.trim()) {
    return { ok: false, error: 'Unsupported token signature algorithm.' };
  }

  const projectId = readFirebaseProjectId();
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;
  const nowSec = Math.floor(Date.now() / 1000);

  const aud = typeof payload.aud === 'string' ? payload.aud : '';
  const iss = typeof payload.iss === 'string' ? payload.iss : '';
  const sub = typeof payload.sub === 'string' ? payload.sub.trim() : '';
  const exp = typeof payload.exp === 'number' ? payload.exp : 0;
  const iat = typeof payload.iat === 'number' ? payload.iat : 0;

  if (aud !== projectId) {
    return { ok: false, error: 'Authentication token audience mismatch.' };
  }
  if (iss !== expectedIssuer) {
    return { ok: false, error: 'Authentication token issuer mismatch.' };
  }
  if (!sub || sub.length > 128) {
    return { ok: false, error: 'Authentication token subject is missing.' };
  }
  if (!Number.isFinite(exp) || exp <= nowSec) {
    return { ok: false, error: 'Authentication session has expired. Please sign in again.' };
  }
  if (!Number.isFinite(iat) || iat > nowSec + 300) {
    return { ok: false, error: 'Authentication token timestamp is invalid.' };
  }

  // Verify RS256 cryptographic signature against Google's official certificate for `kid`
  let certs: Record<string, string>;
  try {
    certs = await fetchGooglePublicCerts(false);
    if (!certs[header.kid]) {
      certs = await fetchGooglePublicCerts(true);
    }
  } catch {
    return { ok: false, error: 'Authentication verification service temporarily unavailable.' };
  }

  const publicCertPem = certs[header.kid];
  if (!publicCertPem) {
    return { ok: false, error: 'Signing key not recognized. Please sign in again.' };
  }

  try {
    const signingInput = `${parts[0]}.${parts[1]}`;
    const signature = base64UrlDecode(parts[2]);
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(signingInput);
    verifier.end();
    const isValidSig = verifier.verify(publicCertPem, signature);
    if (!isValidSig) {
      return { ok: false, error: 'Invalid authentication token signature.' };
    }
  } catch {
    return { ok: false, error: 'Authentication signature verification failed.' };
  }

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const emailVerified = payload.email_verified === true;
  const name =
    typeof payload.name === 'string' && payload.name.trim()
      ? payload.name.trim().slice(0, 120)
      : email.split('@')[0] || 'User';
  const picture = typeof payload.picture === 'string' ? payload.picture.slice(0, 512) : undefined;
  const firebaseObj =
    payload.firebase && typeof payload.firebase === 'object'
      ? (payload.firebase as Record<string, unknown>)
      : undefined;
  const signInProvider =
    firebaseObj && typeof firebaseObj.sign_in_provider === 'string'
      ? firebaseObj.sign_in_provider
      : undefined;

  if (!email) {
    return { ok: false, error: 'Verified Gmail address is required.' };
  }

  return {
    ok: true,
    claims: {
      uid: sub,
      email,
      emailVerified,
      name,
      picture,
      authTime: typeof payload.auth_time === 'number' ? payload.auth_time : undefined,
      issuedAt: iat,
      expiresAt: exp,
      signInProvider,
    },
  };
}

/**
 * Strips stack traces, filesystem paths, DB internals, and technical error details
 * before sending any error message back to clients.
 */
export function sanitizePublicError(err: unknown, fallback = 'Request could not be completed.'): string {
  if (!err) return fallback;
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  const trimmed = raw.trim();
  if (!trimmed) return fallback;

  const sensitivePatterns = [
    /ENOENT|EACCES|EPERM|ECONNREFUSED|SQLITE|POSTGRES|FIRESTORE_INTERNAL/i,
    /\/app\/|\/Users\/|\/home\/|C:\\|node_modules/i,
    /at\s+\S+\s+\(/i,
    /TypeError:|ReferenceError:|SyntaxError:|RangeError:/i,
    /PRIVATE KEY|BEGIN CERTIFICATE|AIzaSy/i,
  ];
  for (const pattern of sensitivePatterns) {
    if (pattern.test(trimmed)) {
      return fallback;
    }
  }
  return trimmed.slice(0, 200);
}

interface PersistedSuperAdminStore {
  version: 1;
  ownerEmail: string;
  admins: AdminAccountRecord[];
  blockedAccounts: BlockedAccountRecord[];
  loginActivity: LoginActivityRecord[];
  auditLogs: PlatformAuditLogEntry[];
  settings: PlatformSecurityAndModuleSettings;
}

interface RateLimitTracker {
  attempts: number[];
  failedCount: number;
  lockedUntil: number;
}

function createDefaultSettings(ownerEmail: string): PlatformSecurityAndModuleSettings {
  return {
    allowStudentRegistration: true,
    allowParentRegistration: true,
    requireEmailVerification: true,
    maxFailedLoginAttempts: 5,
    lockoutDurationMinutes: 15,
    minPasswordLength: 8,
    requireStrongPasswordSymbol: false,
    modules: {
      classes1To10: true,
      booksAndMaterials: true,
      quranAndIslamic: true,
      computerClasses: true,
      digitalTeacher: true,
    },
    maintenanceMode: false,
    updatedAt: Date.now(),
    updatedBy: ownerEmail,
  };
}

function normalizeEmail(raw: string): string {
  return (raw || '').trim().toLowerCase();
}

function isValidEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

function sanitizePermissions(input: Partial<AdminPermissions> | undefined | null): AdminPermissions {
  return {
    manageUsers: Boolean(input?.manageUsers),
    manageBooks: Boolean(input?.manageBooks),
    manageClasses: Boolean(input?.manageClasses),
    manageIslamic: Boolean(input?.manageIslamic),
    manageComputer: Boolean(input?.manageComputer),
    manageDigitalTeacher: Boolean(input?.manageDigitalTeacher),
    viewAuditLogs: Boolean(input?.viewAuditLogs),
    manageSecurity: Boolean(input?.manageSecurity),
    manageSettings: Boolean(input?.manageSettings),
  };
}

export class SuperAdminSecurityEngine {
  private readonly storePath: string;
  private readonly ownerEmail: string;
  private store: PersistedSuperAdminStore;
  private readonly onlineSessions = new Map<string, OnlineSessionInfo>();
  private readonly rateTrackers = new Map<string, RateLimitTracker>();

  constructor(persistentDataDir: string) {
    this.ownerEmail = getConfiguredOwnerEmail();
    this.storePath = path.join(persistentDataDir, 'super-admin-security.json');
    this.store = this.loadStore();
    this.ensureSingleSuperAdminInvariant();
  }

  private loadStore(): PersistedSuperAdminStore {
    try {
      if (fs.existsSync(this.storePath)) {
        const parsed = JSON.parse(fs.readFileSync(this.storePath, 'utf-8')) as Partial<PersistedSuperAdminStore>;
        return {
          version: 1,
          ownerEmail: this.ownerEmail,
          admins: Array.isArray(parsed.admins) ? parsed.admins : [],
          blockedAccounts: Array.isArray(parsed.blockedAccounts) ? parsed.blockedAccounts : [],
          loginActivity: Array.isArray(parsed.loginActivity) ? parsed.loginActivity.slice(0, MAX_LOGIN_ACTIVITY) : [],
          auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs.slice(0, MAX_AUDIT_LOGS) : [],
          settings: parsed.settings
            ? {
                ...createDefaultSettings(this.ownerEmail),
                ...parsed.settings,
                modules: {
                  ...createDefaultSettings(this.ownerEmail).modules,
                  ...(parsed.settings.modules || {}),
                },
              }
            : createDefaultSettings(this.ownerEmail),
        };
      }
    } catch {
      // recreate clean store on corrupt read
    }

    const initial: PersistedSuperAdminStore = {
      version: 1,
      ownerEmail: this.ownerEmail,
      admins: [],
      blockedAccounts: [],
      loginActivity: [],
      auditLogs: [],
      settings: createDefaultSettings(this.ownerEmail),
    };
    return initial;
  }

  private saveStore(): void {
    try {
      atomicWriteFileWithSync(this.storePath, JSON.stringify(this.store, null, 2));
    } catch {
      // non-fatal disk write error
    }
  }

  /**
   * Enforces the strict invariant: Default Super Admin count is ALWAYS exactly 1 (the App Owner).
   * Any other record with role === 'super_admin' is downgraded to 'admin'.
   */
  private ensureSingleSuperAdminInvariant(): void {
    const now = Date.now();
    let ownerRecord = this.store.admins.find((a) => normalizeEmail(a.email) === this.ownerEmail);

    // Prevent any duplicate super_admin records
    for (const admin of this.store.admins) {
      if (normalizeEmail(admin.email) !== this.ownerEmail && admin.role === 'super_admin') {
        admin.role = 'admin';
      }
    }

    if (!ownerRecord) {
      ownerRecord = {
        id: 'owner_super_admin',
        email: this.ownerEmail,
        name: 'App Owner (Super Admin)',
        role: 'super_admin',
        status: 'active',
        permissions: { ...FULL_SUPER_ADMIN_PERMISSIONS },
        createdAt: now,
        updatedAt: now,
        createdBy: 'system_owner_bootstrap',
        loginCount: 0,
        loginHistory: [],
        notes: 'Primary App Creator & Master Super Admin (Protected)',
      };
      this.store.admins.unshift(ownerRecord);
    } else {
      ownerRecord.role = 'super_admin';
      ownerRecord.status = 'active';
      ownerRecord.permissions = { ...FULL_SUPER_ADMIN_PERMISSIONS };
    }

    this.saveStore();
  }

  public getOwnerEmail(): string {
    return this.ownerEmail;
  }

  public getSuperAdminCount(): number {
    return this.store.admins.filter((a) => a.role === 'super_admin' && normalizeEmail(a.email) === this.ownerEmail).length;
  }

  public isOwnerEmail(email: string): boolean {
    return normalizeEmail(email) === this.ownerEmail;
  }

  public isAccountBlocked(email: string, uid?: string): BlockedAccountRecord | null {
    const normalized = normalizeEmail(email);
    if (this.isOwnerEmail(normalized)) return null; // Owner cannot be locked out by normal admins
    return (
      this.store.blockedAccounts.find(
        (b) => b.active && (normalizeEmail(b.email) === normalized || (uid && b.uid === uid))
      ) || null
    );
  }

  /**
   * Per-IP & per-account rate limit + temporary lockout protection.
   */
  public checkRateLimitAndLockout(key: string, maxRequestsPerMinute = 20): {
    allowed: boolean;
    retryAfterSeconds: number;
    reason?: string;
  } {
    const now = Date.now();
    const tracker = this.rateTrackers.get(key) || { attempts: [], failedCount: 0, lockedUntil: 0 };

    if (tracker.lockedUntil > now) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((tracker.lockedUntil - now) / 1000)),
        reason: 'Too many failed attempts. Account temporarily locked for security.',
      };
    }

    tracker.attempts = tracker.attempts.filter((ts) => now - ts < 60_000);
    if (tracker.attempts.length >= maxRequestsPerMinute) {
      const oldest = tracker.attempts[0] || now;
      this.rateTrackers.set(key, tracker);
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((60_000 - (now - oldest)) / 1000)),
        reason: 'Too many requests. Please wait before trying again.',
      };
    }

    tracker.attempts.push(now);
    this.rateTrackers.set(key, tracker);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  public recordFailedAttempt(key: string, actorEmail: string, ip?: string, reason = 'Invalid credentials'): {
    locked: boolean;
    remainingAttempts: number;
    lockoutSeconds: number;
  } {
    const now = Date.now();
    const maxAttempts = Math.max(3, Math.min(10, this.store.settings.maxFailedLoginAttempts || 5));
    const lockMinutes = Math.max(5, Math.min(120, this.store.settings.lockoutDurationMinutes || 15));
    const tracker = this.rateTrackers.get(key) || { attempts: [], failedCount: 0, lockedUntil: 0 };

    tracker.failedCount += 1;
    let locked = false;
    let lockoutSeconds = 0;

    if (tracker.failedCount >= maxAttempts) {
      tracker.lockedUntil = now + lockMinutes * 60 * 1000;
      locked = true;
      lockoutSeconds = lockMinutes * 60;
      this.appendAuditLog({
        eventType: 'security_lockout_triggered',
        actorEmail: actorEmail || 'unknown',
        actorRole: 'anonymous',
        action: 'Temporary account/IP lockout triggered',
        outcome: 'blocked',
        details: `${reason} (${tracker.failedCount} failed attempts; locked ${lockMinutes} min).`,
        ip,
      });
    }

    this.rateTrackers.set(key, tracker);
    return {
      locked,
      remainingAttempts: Math.max(0, maxAttempts - tracker.failedCount),
      lockoutSeconds,
    };
  }

  public clearFailedAttempts(key: string): void {
    const tracker = this.rateTrackers.get(key);
    if (tracker) {
      tracker.failedCount = 0;
      tracker.lockedUntil = 0;
      this.rateTrackers.set(key, tracker);
    }
  }

  public appendAuditLog(entry: {
    eventType: PlatformAuditEventType;
    actorUid?: string;
    actorEmail: string;
    actorName?: string;
    actorRole: PlatformRole | 'anonymous';
    targetId?: string;
    targetEmail?: string;
    action: string;
    outcome: 'success' | 'blocked' | 'failed';
    details: string;
    ip?: string;
  }): PlatformAuditLogEntry {
    const record: PlatformAuditLogEntry = {
      id: `audit_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      timestamp: Date.now(),
      eventType: entry.eventType,
      actorUid: entry.actorUid,
      actorEmail: normalizeEmail(entry.actorEmail) || 'unknown',
      actorName: entry.actorName?.slice(0, 120),
      actorRole: entry.actorRole,
      targetId: entry.targetId,
      targetEmail: entry.targetEmail ? normalizeEmail(entry.targetEmail) : undefined,
      action: entry.action.slice(0, 180),
      outcome: entry.outcome,
      details: entry.details.slice(0, 400),
      ip: entry.ip?.slice(0, 64),
    };
    this.store.auditLogs.unshift(record);
    if (this.store.auditLogs.length > MAX_AUDIT_LOGS) {
      this.store.auditLogs = this.store.auditLogs.slice(0, MAX_AUDIT_LOGS);
    }
    this.saveStore();
    return record;
  }

  public recordLoginActivity(entry: {
    email: string;
    uid?: string;
    name?: string;
    role: PlatformRole | 'anonymous';
    portal: 'super_admin' | 'admin' | 'parent' | 'student';
    outcome: 'success' | 'failed' | 'blocked';
    reason?: string;
    ip?: string;
  }): LoginActivityRecord {
    const record: LoginActivityRecord = {
      id: `login_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      timestamp: Date.now(),
      email: normalizeEmail(entry.email) || 'unknown',
      uid: entry.uid,
      name: entry.name?.slice(0, 120),
      role: entry.role,
      portal: entry.portal,
      outcome: entry.outcome,
      reason: entry.reason?.slice(0, 200),
      ip: entry.ip?.slice(0, 64),
    };
    this.store.loginActivity.unshift(record);
    if (this.store.loginActivity.length > MAX_LOGIN_ACTIVITY) {
      this.store.loginActivity = this.store.loginActivity.slice(0, MAX_LOGIN_ACTIVITY);
    }
    this.saveStore();
    return record;
  }

  public touchOnlineSession(info: {
    uid?: string;
    email: string;
    name: string;
    role: PlatformRole;
    activeView?: string;
  }): void {
    const key = info.uid || normalizeEmail(info.email);
    if (!key) return;
    this.onlineSessions.set(key, {
      sessionKey: key,
      uid: info.uid,
      email: normalizeEmail(info.email),
      name: info.name.slice(0, 120),
      role: info.role,
      activeView: info.activeView?.slice(0, 60),
      lastSeenAt: Date.now(),
    });
    this.pruneExpiredOnlineSessions();
  }

  private pruneExpiredOnlineSessions(): void {
    const cutoff = Date.now() - ONLINE_SESSION_TTL_MS;
    for (const [k, v] of this.onlineSessions.entries()) {
      if (v.lastSeenAt < cutoff) {
        this.onlineSessions.delete(k);
      }
    }
  }

  public getActiveOnlineUsers(): OnlineSessionInfo[] {
    this.pruneExpiredOnlineSessions();
    return Array.from(this.onlineSessions.values()).sort((a, b) => b.lastSeenAt - a.lastSeenAt);
  }

  /**
   * Resolves a verified Firebase user's server-side role and permissions.
   * NEVER trusts client-supplied roles or unverified emails.
   */
  public resolveVerifiedIdentity(claims: VerifiedFirebaseTokenClaims): {
    role: PlatformRole;
    isSuperAdmin: boolean;
    isAdmin: boolean;
    blocked: BlockedAccountRecord | null;
    adminRecord: AdminAccountRecord | null;
    permissions: AdminPermissions | null;
  } {
    const email = normalizeEmail(claims.email);
    if (!claims.emailVerified) {
      return {
        role: 'parent',
        isSuperAdmin: false,
        isAdmin: false,
        blocked: null,
        adminRecord: null,
        permissions: null,
      };
    }

    const blocked = this.isAccountBlocked(email, claims.uid);
    if (blocked) {
      return {
        role: 'parent',
        isSuperAdmin: false,
        isAdmin: false,
        blocked,
        adminRecord: null,
        permissions: null,
      };
    }

    if (this.isOwnerEmail(email)) {
      const ownerRecord = this.store.admins.find((a) => normalizeEmail(a.email) === this.ownerEmail) || null;
      if (ownerRecord && (!ownerRecord.uid || ownerRecord.uid !== claims.uid)) {
        ownerRecord.uid = claims.uid;
        ownerRecord.name = claims.name || ownerRecord.name;
        ownerRecord.updatedAt = Date.now();
        this.saveStore();
      }
      return {
        role: 'super_admin',
        isSuperAdmin: true,
        isAdmin: true,
        blocked: null,
        adminRecord: ownerRecord,
        permissions: { ...FULL_SUPER_ADMIN_PERMISSIONS },
      };
    }

    const adminRecord = this.store.admins.find(
      (a) => a.role === 'admin' && (normalizeEmail(a.email) === email || (a.uid && a.uid === claims.uid))
    );

    if (adminRecord && adminRecord.status === 'active') {
      if (!adminRecord.uid) {
        adminRecord.uid = claims.uid;
        adminRecord.updatedAt = Date.now();
        this.saveStore();
      }
      return {
        role: 'admin',
        isSuperAdmin: false,
        isAdmin: true,
        blocked: null,
        adminRecord,
        permissions: { ...adminRecord.permissions },
      };
    }

    return {
      role: 'parent',
      isSuperAdmin: false,
      isAdmin: false,
      blocked: null,
      adminRecord: adminRecord || null,
      permissions: null,
    };
  }

  public verifyPortalLogin(
    claims: VerifiedFirebaseTokenClaims,
    requestedPortal: 'super_admin' | 'admin',
    ip?: string,
    userAgent?: string
  ): {
    ok: boolean;
    status: number;
    role: PlatformRole;
    isSuperAdmin: boolean;
    isAdmin: boolean;
    permissions: AdminPermissions | null;
    error?: string;
  } {
    const email = normalizeEmail(claims.email);
    if (!claims.emailVerified) {
      this.recordLoginActivity({
        email,
        uid: claims.uid,
        name: claims.name,
        role: 'anonymous',
        portal: requestedPortal,
        outcome: 'blocked',
        reason: 'Email address is not verified by Google.',
        ip,
      });
      this.appendAuditLog({
        eventType: 'unauthorized_access_attempt',
        actorUid: claims.uid,
        actorEmail: email,
        actorName: claims.name,
        actorRole: 'anonymous',
        action: `Blocked unverified email attempt on ${requestedPortal} portal`,
        outcome: 'blocked',
        details: 'Email verification is strictly required for administrative login.',
        ip,
      });
      return {
        ok: false,
        status: 403,
        role: 'parent',
        isSuperAdmin: false,
        isAdmin: false,
        permissions: null,
        error: 'Verified Google account is required for portal access.',
      };
    }

    const identity = this.resolveVerifiedIdentity(claims);

    if (identity.blocked) {
      this.recordLoginActivity({
        email,
        uid: claims.uid,
        name: claims.name,
        role: 'parent',
        portal: requestedPortal,
        outcome: 'blocked',
        reason: identity.blocked.reason,
        ip,
      });
      this.appendAuditLog({
        eventType: 'unauthorized_access_attempt',
        actorUid: claims.uid,
        actorEmail: email,
        actorName: claims.name,
        actorRole: 'parent',
        action: `Blocked account attempted ${requestedPortal} login`,
        outcome: 'blocked',
        details: `Account is blocked: ${identity.blocked.reason}`,
        ip,
      });
      return {
        ok: false,
        status: 403,
        role: 'parent',
        isSuperAdmin: false,
        isAdmin: false,
        permissions: null,
        error: 'This account has been suspended or blocked by the App Owner.',
      };
    }

    if (requestedPortal === 'super_admin') {
      if (!identity.isSuperAdmin) {
        this.recordFailedAttempt(`portal:${ip || 'unknown'}:${email}`, email, ip, 'Unauthorized Super Admin portal attempt');
        this.recordLoginActivity({
          email,
          uid: claims.uid,
          name: claims.name,
          role: identity.role,
          portal: 'super_admin',
          outcome: 'blocked',
          reason: 'Not the authorized App Owner / Super Admin.',
          ip,
        });
        this.appendAuditLog({
          eventType: 'unauthorized_access_attempt',
          actorUid: claims.uid,
          actorEmail: email,
          actorName: claims.name,
          actorRole: identity.role,
          action: 'Unauthorized Super Admin portal login attempt',
          outcome: 'blocked',
          details: 'Gmail is authenticated with Google but is NOT authorized as Super Admin.',
          ip,
        });
        return {
          ok: false,
          status: 403,
          role: identity.role,
          isSuperAdmin: false,
          isAdmin: identity.isAdmin,
          permissions: identity.permissions,
          error: 'Access Denied: Only the verified App Owner can sign in to the Super Admin Portal.',
        };
      }
    } else if (requestedPortal === 'admin') {
      if (!identity.isAdmin) {
        const statusMsg =
          identity.adminRecord && identity.adminRecord.status !== 'active'
            ? `Admin account is currently ${identity.adminRecord.status}. Contact the App Owner.`
            : 'Access Denied: This Gmail is not an approved Admin account.';
        this.recordFailedAttempt(`portal:${ip || 'unknown'}:${email}`, email, ip, statusMsg);
        this.recordLoginActivity({
          email,
          uid: claims.uid,
          name: claims.name,
          role: 'parent',
          portal: 'admin',
          outcome: 'blocked',
          reason: statusMsg,
          ip,
        });
        this.appendAuditLog({
          eventType: 'unauthorized_access_attempt',
          actorUid: claims.uid,
          actorEmail: email,
          actorName: claims.name,
          actorRole: 'parent',
          action: 'Unauthorized Admin portal login attempt',
          outcome: 'blocked',
          details: statusMsg,
          ip,
        });
        return {
          ok: false,
          status: 403,
          role: 'parent',
          isSuperAdmin: false,
          isAdmin: false,
          permissions: null,
          error: statusMsg,
        };
      }
    }

    // Success: update login metadata, clear failed attempts, record online presence & audit log
    const now = Date.now();
    this.clearFailedAttempts(`portal:${ip || 'unknown'}:${email}`);

    if (identity.adminRecord) {
      identity.adminRecord.uid = claims.uid;
      identity.adminRecord.lastLoginAt = now;
      identity.adminRecord.loginCount = (identity.adminRecord.loginCount || 0) + 1;
      identity.adminRecord.updatedAt = now;
      if (claims.name && identity.adminRecord.name === 'App Owner (Super Admin)') {
        identity.adminRecord.name = claims.name;
      }
      identity.adminRecord.loginHistory = [
        {
          timestamp: now,
          ip: ip?.slice(0, 64),
          userAgent: userAgent?.slice(0, 140),
          portal: requestedPortal,
          outcome: 'success' as const,
        },
        ...(identity.adminRecord.loginHistory || []),
      ].slice(0, MAX_ADMIN_LOGIN_HISTORY);
      this.saveStore();
    }

    this.touchOnlineSession({
      uid: claims.uid,
      email,
      name: claims.name,
      role: identity.role,
      activeView: identity.isSuperAdmin ? 'super-admin' : 'admin-portal',
    });

    this.recordLoginActivity({
      email,
      uid: claims.uid,
      name: claims.name,
      role: identity.role,
      portal: requestedPortal,
      outcome: 'success',
      ip,
    });

    this.appendAuditLog({
      eventType: identity.isSuperAdmin ? 'super_admin_login_success' : 'admin_login_success',
      actorUid: claims.uid,
      actorEmail: email,
      actorName: claims.name,
      actorRole: identity.role,
      action: identity.isSuperAdmin
        ? 'Super Admin verified Google & server authentication'
        : 'Admin verified Google & server authentication',
      outcome: 'success',
      details: `Signed in via ${requestedPortal} portal with RS256-verified Firebase ID token.`,
      ip,
    });

    return {
      ok: true,
      status: 200,
      role: identity.role,
      isSuperAdmin: identity.isSuperAdmin,
      isAdmin: identity.isAdmin,
      permissions: identity.permissions,
    };
  }

  // --- Super Admin Only: Admin Lifecycle Management ---

  public createOrApproveAdmin(
    actor: VerifiedFirebaseTokenClaims,
    input: {
      email: string;
      name: string;
      status?: AdminAccountStatus;
      permissions?: Partial<AdminPermissions>;
      notes?: string;
    },
    ip?: string
  ): { ok: true; admin: AdminAccountRecord } | { ok: false; status: number; error: string } {
    if (!this.isOwnerEmail(actor.email)) {
      this.appendAuditLog({
        eventType: 'privilege_escalation_blocked',
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorName: actor.name,
        actorRole: 'admin',
        action: 'Non-owner attempted to create admin',
        outcome: 'blocked',
        details: 'Only the App Owner (Super Admin) can create or approve Admin accounts.',
        ip,
      });
      return { ok: false, status: 403, error: 'Only the Super Admin (App Owner) can manage Admins.' };
    }

    const email = normalizeEmail(input.email);
    const name = (input.name || '').trim().slice(0, 120);
    if (!isValidEmailFormat(email)) {
      return { ok: false, status: 400, error: 'Please enter a valid Gmail / email address.' };
    }
    if (!name || name.length < 2) {
      return { ok: false, status: 400, error: 'Admin name must be at least 2 characters.' };
    }
    if (this.isOwnerEmail(email)) {
      return { ok: false, status: 400, error: 'App Owner is already the primary Super Admin.' };
    }

    const existing = this.store.admins.find((a) => normalizeEmail(a.email) === email);
    if (existing) {
      return { ok: false, status: 409, error: 'An admin account with this Gmail already exists.' };
    }

    const allowedStatuses: AdminAccountStatus[] = ['pending', 'active', 'suspended', 'blocked'];
    const status: AdminAccountStatus =
      input.status && allowedStatuses.includes(input.status) ? input.status : 'active';
    const permissions = input.permissions
      ? sanitizePermissions(input.permissions)
      : { ...DEFAULT_NORMAL_ADMIN_PERMISSIONS };

    const now = Date.now();
    const record: AdminAccountRecord = {
      id: `adm_${now}_${crypto.randomBytes(4).toString('hex')}`,
      email,
      name,
      role: 'admin', // NEVER allow creating a second super_admin
      status,
      permissions,
      createdAt: now,
      updatedAt: now,
      createdBy: actor.email,
      loginCount: 0,
      loginHistory: [],
      notes: input.notes ? input.notes.trim().slice(0, 240) : undefined,
    };

    this.store.admins.push(record);
    this.saveStore();

    this.appendAuditLog({
      eventType: status === 'active' ? 'admin_approved' : 'admin_created',
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: 'super_admin',
      targetId: record.id,
      targetEmail: record.email,
      action: `Created Admin account (${status})`,
      outcome: 'success',
      details: `Admin ${record.name} <${record.email}> created with role=admin, status=${status}.`,
      ip,
    });

    return { ok: true, admin: record };
  }

  public updateAdmin(
    actor: VerifiedFirebaseTokenClaims,
    adminId: string,
    patch: {
      name?: string;
      status?: AdminAccountStatus;
      permissions?: Partial<AdminPermissions>;
      role?: string;
      notes?: string;
    },
    ip?: string
  ): { ok: true; admin: AdminAccountRecord } | { ok: false; status: number; error: string } {
    if (!this.isOwnerEmail(actor.email)) {
      this.appendAuditLog({
        eventType: 'privilege_escalation_blocked',
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorName: actor.name,
        actorRole: 'admin',
        targetId: adminId,
        action: 'Non-owner attempted to modify admin account',
        outcome: 'blocked',
        details: 'Normal Admins cannot modify Admin roles, permissions, or Super Admin.',
        ip,
      });
      return { ok: false, status: 403, error: 'Only the Super Admin (App Owner) can modify Admin accounts.' };
    }

    if (patch.role === 'super_admin') {
      this.appendAuditLog({
        eventType: 'privilege_escalation_blocked',
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorName: actor.name,
        actorRole: 'super_admin',
        targetId: adminId,
        action: 'Blocked attempt to create duplicate Super Admin',
        outcome: 'blocked',
        details: 'System policy restricts Super Admin count to 1 primary App Owner.',
        ip,
      });
      return { ok: false, status: 403, error: 'Only one primary Super Admin (App Owner) is allowed by default.' };
    }

    const target = this.store.admins.find((a) => a.id === adminId);
    if (!target) {
      return { ok: false, status: 404, error: 'Admin account not found.' };
    }

    if (target.role === 'super_admin' || this.isOwnerEmail(target.email)) {
      return { ok: false, status: 403, error: 'The primary Super Admin account is protected and cannot be suspended or downgraded.' };
    }

    const prevStatus = target.status;
    if (typeof patch.name === 'string' && patch.name.trim().length >= 2) {
      target.name = patch.name.trim().slice(0, 120);
    }
    const allowedStatuses: AdminAccountStatus[] = ['pending', 'active', 'suspended', 'blocked'];
    if (patch.status && allowedStatuses.includes(patch.status)) {
      target.status = patch.status;
    }
    if (patch.permissions) {
      target.permissions = sanitizePermissions(patch.permissions);
    }
    if (typeof patch.notes === 'string') {
      target.notes = patch.notes.trim().slice(0, 240);
    }
    target.updatedAt = Date.now();
    this.saveStore();

    const eventType: PlatformAuditEventType =
      patch.status && patch.status !== prevStatus
        ? patch.status === 'blocked'
          ? 'admin_blocked'
          : patch.status === 'suspended'
            ? 'admin_suspended'
            : patch.status === 'active'
              ? 'admin_approved'
              : 'admin_updated'
        : patch.permissions
          ? 'admin_permissions_updated'
          : 'admin_updated';

    this.appendAuditLog({
      eventType,
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: 'super_admin',
      targetId: target.id,
      targetEmail: target.email,
      action: `Updated Admin (${target.email}) -> status=${target.status}`,
      outcome: 'success',
      details: `Status: ${prevStatus} -> ${target.status}. Permissions updated: ${Boolean(patch.permissions)}.`,
      ip,
    });

    return { ok: true, admin: target };
  }

  public deleteAdmin(
    actor: VerifiedFirebaseTokenClaims,
    adminId: string,
    ip?: string
  ): { ok: true; deletedEmail: string; deletedUid?: string } | { ok: false; status: number; error: string } {
    if (!this.isOwnerEmail(actor.email)) {
      this.appendAuditLog({
        eventType: 'privilege_escalation_blocked',
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorName: actor.name,
        actorRole: 'admin',
        targetId: adminId,
        action: 'Non-owner attempted to delete an Admin',
        outcome: 'blocked',
        details: 'Only the Super Admin (App Owner) can delete Admin accounts.',
        ip,
      });
      return { ok: false, status: 403, error: 'Only the Super Admin (App Owner) can delete Admin accounts.' };
    }

    const idx = this.store.admins.findIndex((a) => a.id === adminId);
    if (idx === -1) {
      return { ok: false, status: 404, error: 'Admin account not found.' };
    }

    const target = this.store.admins[idx];
    if (target.role === 'super_admin' || this.isOwnerEmail(target.email)) {
      return { ok: false, status: 403, error: 'The primary Super Admin (App Owner) cannot be deleted.' };
    }

    this.store.admins.splice(idx, 1);
    this.saveStore();

    this.appendAuditLog({
      eventType: 'admin_deleted',
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: 'super_admin',
      targetId: target.id,
      targetEmail: target.email,
      action: `Deleted Admin account (${target.email})`,
      outcome: 'success',
      details: `Removed Admin ${target.name} <${target.email}> permanently.`,
      ip,
    });

    return { ok: true, deletedEmail: target.email, deletedUid: target.uid };
  }

  // --- Blocked Accounts Management ---

  public blockAccount(
    actor: VerifiedFirebaseTokenClaims,
    actorRole: PlatformRole,
    input: { email: string; uid?: string; displayName?: string; reason: string },
    ip?: string
  ): { ok: true; record: BlockedAccountRecord } | { ok: false; status: number; error: string } {
    const email = normalizeEmail(input.email);
    if (!isValidEmailFormat(email)) {
      return { ok: false, status: 400, error: 'Valid email address is required to block an account.' };
    }
    if (this.isOwnerEmail(email)) {
      this.appendAuditLog({
        eventType: 'privilege_escalation_blocked',
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorName: actor.name,
        actorRole,
        targetEmail: email,
        action: 'Blocked attempt to suspend App Owner',
        outcome: 'blocked',
        details: 'Super Admin (App Owner) account cannot be blocked.',
        ip,
      });
      return { ok: false, status: 403, error: 'The App Owner account cannot be blocked.' };
    }

    // Normal admin cannot block another admin
    const targetAdmin = this.store.admins.find((a) => normalizeEmail(a.email) === email);
    if (targetAdmin && actorRole !== 'super_admin') {
      return { ok: false, status: 403, error: 'Only the Super Admin can block another Admin account.' };
    }

    const reason = (input.reason || 'Blocked by administrator').trim().slice(0, 240);
    const existing = this.store.blockedAccounts.find((b) => normalizeEmail(b.email) === email);
    const now = Date.now();
    let record: BlockedAccountRecord;
    if (existing) {
      existing.active = true;
      existing.reason = reason;
      existing.blockedBy = actor.email;
      existing.blockedAt = now;
      if (input.uid) existing.uid = input.uid;
      if (input.displayName) existing.displayName = input.displayName.slice(0, 120);
      record = existing;
    } else {
      record = {
        id: `blk_${now}_${crypto.randomBytes(4).toString('hex')}`,
        email,
        uid: input.uid?.slice(0, 128),
        displayName: input.displayName?.slice(0, 120),
        reason,
        blockedBy: actor.email,
        blockedAt: now,
        active: true,
      };
      this.store.blockedAccounts.unshift(record);
    }

    if (targetAdmin && targetAdmin.role === 'admin') {
      targetAdmin.status = 'blocked';
      targetAdmin.updatedAt = now;
    }

    this.saveStore();

    this.appendAuditLog({
      eventType: 'account_blocked',
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole,
      targetId: record.id,
      targetEmail: record.email,
      action: `Blocked account ${record.email}`,
      outcome: 'success',
      details: `Reason: ${record.reason}`,
      ip,
    });

    return { ok: true, record };
  }

  public unblockAccount(
    actor: VerifiedFirebaseTokenClaims,
    actorRole: PlatformRole,
    blockId: string,
    ip?: string
  ): { ok: true; email: string } | { ok: false; status: number; error: string } {
    const target = this.store.blockedAccounts.find((b) => b.id === blockId);
    if (!target) {
      return { ok: false, status: 404, error: 'Blocked account record not found.' };
    }
    target.active = false;
    this.saveStore();

    this.appendAuditLog({
      eventType: 'account_unblocked',
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole,
      targetId: target.id,
      targetEmail: target.email,
      action: `Unblocked account ${target.email}`,
      outcome: 'success',
      details: `Account access restored by ${actor.email}.`,
      ip,
    });

    return { ok: true, email: target.email };
  }

  // --- Platform Settings ---

  public getSettings(): PlatformSecurityAndModuleSettings {
    return { ...this.store.settings, modules: { ...this.store.settings.modules } };
  }

  public updateSettings(
    actor: VerifiedFirebaseTokenClaims,
    actorRole: PlatformRole,
    patch: Partial<PlatformSecurityAndModuleSettings>,
    ip?: string
  ): PlatformSecurityAndModuleSettings {
    const current = this.store.settings;
    const next: PlatformSecurityAndModuleSettings = {
      allowStudentRegistration:
        typeof patch.allowStudentRegistration === 'boolean'
          ? patch.allowStudentRegistration
          : current.allowStudentRegistration,
      allowParentRegistration:
        typeof patch.allowParentRegistration === 'boolean'
          ? patch.allowParentRegistration
          : current.allowParentRegistration,
      requireEmailVerification:
        typeof patch.requireEmailVerification === 'boolean'
          ? patch.requireEmailVerification
          : current.requireEmailVerification,
      maxFailedLoginAttempts:
        typeof patch.maxFailedLoginAttempts === 'number' && Number.isFinite(patch.maxFailedLoginAttempts)
          ? Math.max(3, Math.min(10, Math.round(patch.maxFailedLoginAttempts)))
          : current.maxFailedLoginAttempts,
      lockoutDurationMinutes:
        typeof patch.lockoutDurationMinutes === 'number' && Number.isFinite(patch.lockoutDurationMinutes)
          ? Math.max(5, Math.min(120, Math.round(patch.lockoutDurationMinutes)))
          : current.lockoutDurationMinutes,
      minPasswordLength:
        typeof patch.minPasswordLength === 'number' && Number.isFinite(patch.minPasswordLength)
          ? Math.max(8, Math.min(20, Math.round(patch.minPasswordLength)))
          : current.minPasswordLength,
      requireStrongPasswordSymbol:
        typeof patch.requireStrongPasswordSymbol === 'boolean'
          ? patch.requireStrongPasswordSymbol
          : current.requireStrongPasswordSymbol,
      modules: {
        classes1To10:
          typeof patch.modules?.classes1To10 === 'boolean'
            ? patch.modules.classes1To10
            : current.modules.classes1To10,
        booksAndMaterials:
          typeof patch.modules?.booksAndMaterials === 'boolean'
            ? patch.modules.booksAndMaterials
            : current.modules.booksAndMaterials,
        quranAndIslamic:
          typeof patch.modules?.quranAndIslamic === 'boolean'
            ? patch.modules.quranAndIslamic
            : current.modules.quranAndIslamic,
        computerClasses:
          typeof patch.modules?.computerClasses === 'boolean'
            ? patch.modules.computerClasses
            : current.modules.computerClasses,
        digitalTeacher:
          typeof patch.modules?.digitalTeacher === 'boolean'
            ? patch.modules.digitalTeacher
            : current.modules.digitalTeacher,
      },
      maintenanceMode:
        typeof patch.maintenanceMode === 'boolean' ? patch.maintenanceMode : current.maintenanceMode,
      updatedAt: Date.now(),
      updatedBy: actor.email,
    };

    this.store.settings = next;
    this.saveStore();

    this.appendAuditLog({
      eventType: 'platform_settings_updated',
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole,
      action: 'Updated platform security & module settings',
      outcome: 'success',
      details: `Max attempts=${next.maxFailedLoginAttempts}, Lockout=${next.lockoutDurationMinutes}m, StudentReg=${next.allowStudentRegistration}, ParentReg=${next.allowParentRegistration}.`,
      ip,
    });

    return next;
  }

  public getAuditLogs(limitCount = 200): PlatformAuditLogEntry[] {
    return this.store.auditLogs.slice(0, Math.max(1, Math.min(MAX_AUDIT_LOGS, limitCount)));
  }

  public getAdmins(): AdminAccountRecord[] {
    return this.store.admins.map((a) => ({
      ...a,
      permissions: { ...a.permissions },
      loginHistory: [...(a.loginHistory || [])],
    }));
  }

  public getOverview(): SuperAdminOverviewPayload {
    const now = Date.now();
    const dayAgo = now - 24 * 60 * 60 * 1000;
    const onlineUsers = this.getActiveOnlineUsers();
    const activeBlocked = this.store.blockedAccounts.filter((b) => b.active);

    const activeAdmins = this.store.admins.filter((a) => a.status === 'active').length;
    const pendingAdmins = this.store.admins.filter((a) => a.status === 'pending').length;
    const suspendedAdmins = this.store.admins.filter((a) => a.status === 'suspended').length;
    const blockedAdmins = this.store.admins.filter((a) => a.status === 'blocked').length;

    const failedLoginAttempts = this.store.loginActivity.filter((l) => l.outcome === 'failed').length;
    const unauthorizedAttempts = this.store.auditLogs.filter(
      (a) => a.eventType === 'unauthorized_access_attempt' || a.eventType === 'privilege_escalation_blocked'
    ).length;
    const successfulLogins24h = this.store.loginActivity.filter(
      (l) => l.outcome === 'success' && l.timestamp >= dayAgo
    ).length;

    return {
      ownerEmail: this.ownerEmail,
      superAdminCount: this.getSuperAdminCount(),
      stats: {
        totalAdmins: this.store.admins.length,
        activeAdmins,
        pendingAdmins,
        suspendedAdmins,
        blockedAdmins,
        totalLoginActivity: this.store.loginActivity.length,
        successfulLogins24h,
        failedLoginAttempts,
        unauthorizedAttempts,
        blockedAccountsCount: activeBlocked.length,
        onlineUsersCount: onlineUsers.length,
      },
      onlineUsers,
      admins: this.getAdmins(),
      blockedAccounts: activeBlocked,
      recentLogins: this.store.loginActivity.slice(0, 80),
      auditLogs: this.store.auditLogs.slice(0, 150),
      settings: this.getSettings(),
      contentCatalog: {
        classesRange: 'Classes 1 to 10 (Nepal CDC)',
        totalClasses: 10,
        islamicModules: ['Quran (Nepali & Urdu)', 'Amma Para (Juz 30)', 'Alif Ba / Noorani Qaida', 'Daily Duas & Islamic Books'],
        computerCoursesCount: 10,
        digitalTeacherEnabled: this.store.settings.modules.digitalTeacher,
      },
    };
  }
}
