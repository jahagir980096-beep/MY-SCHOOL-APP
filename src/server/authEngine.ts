import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { atomicWriteFileWithSync } from './silentBackupEngine.ts';

export interface ServerParentSecurityRecord {
  version: 2 | 3;
  parentName: string;
  parentPasswordHash: string;
  /** Optional legacy field retained only for backward-compatibility with pre-v3 records */
  parentPinHash?: string;
  recoveryQuestion: string;
  recoveryAnswerHash: string;
  recoveryCodeHash: string;
  autoLockMinutes: number;
  createdAt: number;
  updatedAt: number;
}

export interface ServerSecurityAuditEvent {
  id: string;
  timestamp: number;
  type: string;
  success: boolean;
  message: string;
}

export interface ServerSecurityStore {
  account: ServerParentSecurityRecord | null;
  failedAttempts: number;
  lockedUntil: number;
  lastFailedAt: number;
  auditLogs: ServerSecurityAuditEvent[];
}

export interface VerifiedSessionInfo {
  tokenId: string;
  role: 'parent';
  parentName: string;
  issuedAt: number;
  expiresAt: number;
  lastActivityAt: number;
}

// Explicit weak credential blocklist — ZERO default/dummy passwords ever accepted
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
]);

export function validateStrongPasswordServer(password: string): string | null {
  const clean = (password || '').trim();
  const lower = clean.toLowerCase();
  if (clean.length < 8) return 'Password must be at least 8 characters long.';
  if (!/[A-Za-z]/.test(clean) || !/[0-9]/.test(clean)) {
    return 'Password must contain both letters and numbers.';
  }
  if (FORBIDDEN_PASSWORDS.has(lower) || /^(admin|parent|demo|test|password|qwerty)\d*$/i.test(lower)) {
    return 'Common or dummy passwords are not allowed.';
  }
  if (/^(.)\1+$/.test(clean)) {
    return 'Password cannot repeat a single character.';
  }
  return null;
}

export function hashSecretServer(secret: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret.trim(), salt, 32, { N: 16384, r: 8, p: 1 }).toString('hex');
  return `scrypt$16384$8$1$${salt}$${derived}`;
}

export function verifySecretCompatibleServer(secret: string, storedHash?: string | null): boolean {
  const normalized = (secret || '').trim();
  if (!normalized || !storedHash || !storedHash.trim()) return false;
  const hash = storedHash.trim();

  if (hash.startsWith('scrypt$')) {
    const parts = hash.split('$');
    if (parts.length !== 6) return false;
    const N = Number.parseInt(parts[1], 10);
    const r = Number.parseInt(parts[2], 10);
    const p = Number.parseInt(parts[3], 10);
    const salt = parts[4];
    const expectedHex = parts[5];
    if (!Number.isFinite(N) || !Number.isFinite(r) || !Number.isFinite(p) || !salt || !expectedHex) {
      return false;
    }
    const derived = crypto.scryptSync(normalized, salt, 32, { N, r, p });
    const expected = Buffer.from(expectedHex, 'hex');
    return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
  }

  if (hash.startsWith('pbkdf2_sha256$')) {
    const parts = hash.split('$');
    if (parts.length !== 4) return false;
    const iterations = Number.parseInt(parts[1], 10);
    const salt = Buffer.from(parts[2], 'hex');
    const expected = Buffer.from(parts[3], 'hex');
    if (!Number.isFinite(iterations) || iterations < 1000 || salt.length === 0 || expected.length === 0) {
      return false;
    }
    const derived = crypto.pbkdf2Sync(normalized, salt, iterations, 32, 'sha256');
    return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
  }

  // Support legacy SHA-256 hash format for existing pre-upgrade accounts ONLY when storedHash is explicitly present
  if (/^[a-f0-9]{64}$/i.test(hash)) {
    const candidate = crypto
      .createHash('sha256')
      .update(`my-smart-school-offline-salt::${normalized}`)
      .digest('hex');
    const expectedBuf = Buffer.from(hash.toLowerCase());
    const candBuf = Buffer.from(candidate);
    return expectedBuf.length === candBuf.length && crypto.timingSafeEqual(expectedBuf, candBuf);
  }

  return false;
}

export function generateServerRecoveryCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(12);
  const chars = Array.from(bytes).map((b) => alphabet[b % alphabet.length]);
  return `MSS-${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8, 12).join('')}`;
}

export class ParentAuthEngine {
  private readonly storePath: string;
  private readonly sessionSecret: Buffer;
  private readonly activeSessions = new Map<string, VerifiedSessionInfo>();

  constructor(persistentDataDir: string) {
    fs.mkdirSync(persistentDataDir, { recursive: true });
    this.storePath = path.join(persistentDataDir, 'parent-security.json');
    const envSecret = (process.env.SESSION_SECRET || '').trim();
    this.sessionSecret = envSecret
      ? crypto.createHash('sha256').update(envSecret).digest()
      : crypto.randomBytes(32);
  }

  private readStore(): ServerSecurityStore {
    for (const candidate of [this.storePath, `${this.storePath}.bak`]) {
      try {
        if (fs.existsSync(candidate)) {
          const raw = fs.readFileSync(candidate, 'utf8');
          if (!raw.trim()) continue;
          const parsed = JSON.parse(raw) as Partial<ServerSecurityStore>;
          return {
            account: parsed.account ?? null,
            failedAttempts: typeof parsed.failedAttempts === 'number' ? parsed.failedAttempts : 0,
            lockedUntil: typeof parsed.lockedUntil === 'number' ? parsed.lockedUntil : 0,
            lastFailedAt: typeof parsed.lastFailedAt === 'number' ? parsed.lastFailedAt : 0,
            auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
          };
        }
      } catch {
        // Fall through to .bak copy if primary file was interrupted mid-write
      }
    }
    return {
      account: null,
      failedAttempts: 0,
      lockedUntil: 0,
      lastFailedAt: 0,
      auditLogs: [],
    };
  }

  private writeStore(store: ServerSecurityStore): void {
    atomicWriteFileWithSync(this.storePath, JSON.stringify(store, null, 2), {
      mode: 0o600,
      keepBackupCopy: true,
    });
  }

  private appendAudit(store: ServerSecurityStore, type: string, success: boolean, message: string): void {
    store.auditLogs.unshift({
      id: `saud_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      timestamp: Date.now(),
      type,
      success,
      message: message.slice(0, 260),
    });
    if (store.auditLogs.length > 200) {
      store.auditLogs = store.auditLogs.slice(0, 200);
    }
  }

  public getStatus(): {
    configured: boolean;
    parentName: string | null;
    recoveryQuestion: string | null;
    autoLockMinutes: number;
    lockoutRemainingSeconds: number;
  } {
    const store = this.readStore();
    const remainingMs = store.lockedUntil - Date.now();
    return {
      configured: Boolean(store.account),
      parentName: store.account?.parentName ?? null,
      recoveryQuestion: store.account?.recoveryQuestion ?? null,
      autoLockMinutes: store.account?.autoLockMinutes ?? 10,
      lockoutRemainingSeconds: remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0,
    };
  }

  public getStoredPasswordHash(): string | null {
    const acc = this.readStore().account;
    return acc?.parentPasswordHash || acc?.parentPinHash || null;
  }

  public getAuditLogs(): ServerSecurityAuditEvent[] {
    return this.readStore().auditLogs;
  }

  private issueSessionToken(parentName: string, autoLockMinutes: number): {
    token: string;
    expiresAt: number;
  } {
    const tokenId = crypto.randomBytes(24).toString('hex');
    const now = Date.now();
    const ttlMs = Math.max(5, Math.min(60, autoLockMinutes || 10)) * 60 * 1000;
    const expiresAt = now + ttlMs;
    const info: VerifiedSessionInfo = {
      tokenId,
      role: 'parent',
      parentName,
      issuedAt: now,
      expiresAt,
      lastActivityAt: now,
    };
    this.activeSessions.set(tokenId, info);

    const payload = `${tokenId}.${expiresAt}`;
    const sig = crypto.createHmac('sha256', this.sessionSecret).update(payload).digest('hex');
    return {
      token: `${payload}.${sig}`,
      expiresAt,
    };
  }

  public verifyBearerToken(authHeader?: string | null): VerifiedSessionInfo | null {
    if (!authHeader || typeof authHeader !== 'string') return null;
    const match = /^Bearer\s+([A-Za-z0-9._-]+)$/i.exec(authHeader.trim());
    if (!match) return null;
    const raw = match[1];
    const parts = raw.split('.');
    if (parts.length !== 3) return null;
    const [tokenId, expiresStr, sig] = parts;
    const payload = `${tokenId}.${expiresStr}`;
    const expectedSig = crypto.createHmac('sha256', this.sessionSecret).update(payload).digest('hex');

    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const session = this.activeSessions.get(tokenId);
    if (!session) return null;

    const now = Date.now();
    if (now > session.expiresAt) {
      this.activeSessions.delete(tokenId);
      return null;
    }

    // Slide inactivity expiration forward on valid activity
    const store = this.readStore();
    const ttlMs = Math.max(5, Math.min(60, store.account?.autoLockMinutes || 10)) * 60 * 1000;
    session.lastActivityAt = now;
    session.expiresAt = now + ttlMs;
    return session;
  }

  public revokeBearerToken(authHeader?: string | null): void {
    if (!authHeader || typeof authHeader !== 'string') return;
    const match = /^Bearer\s+([A-Za-z0-9._-]+)$/i.exec(authHeader.trim());
    if (!match) return;
    const tokenId = match[1].split('.')[0];
    if (tokenId) {
      this.activeSessions.delete(tokenId);
    }
  }

  public revokeAllSessions(): void {
    this.activeSessions.clear();
  }

  public setupFirstTimeAccount(params: {
    parentName: string;
    password: string;
    recoveryQuestion: string;
    recoveryAnswer: string;
    recoveryCode?: string;
    autoLockMinutes?: number;
  }): {
    ok: boolean;
    status: number;
    error?: string;
    token?: string;
    expiresAt?: number;
    recoveryCode?: string;
  } {
    const store = this.readStore();
    if (store.account) {
      return {
        ok: false,
        status: 409,
        error: 'Parent account is already configured. Please sign in with your Parent Password.',
      };
    }

    const parentName = (params.parentName || '').trim().slice(0, 80);
    if (parentName.length < 2) {
      return { ok: false, status: 400, error: 'Parent name is required (at least 2 characters).' };
    }

    const passErr = validateStrongPasswordServer(params.password);
    if (passErr) return { ok: false, status: 400, error: passErr };

    const recoveryQuestion = (params.recoveryQuestion || '').trim().slice(0, 180);
    const recoveryAnswer = (params.recoveryAnswer || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!recoveryQuestion || recoveryAnswer.length < 2) {
      return { ok: false, status: 400, error: 'Security recovery question and answer are required.' };
    }

    const recoveryCode = (params.recoveryCode || '').trim().toUpperCase() || generateServerRecoveryCode();
    const autoLockMinutes = Math.max(5, Math.min(60, Number(params.autoLockMinutes) || 10));
    const now = Date.now();

    store.account = {
      version: 3,
      parentName,
      parentPasswordHash: hashSecretServer(params.password),
      recoveryQuestion,
      recoveryAnswerHash: hashSecretServer(recoveryAnswer),
      recoveryCodeHash: hashSecretServer(recoveryCode.toLowerCase()),
      autoLockMinutes,
      createdAt: now,
      updatedAt: now,
    };
    store.failedAttempts = 0;
    store.lockedUntil = 0;
    this.appendAudit(store, 'parent_setup_completed', true, `First-time Parent account created for ${parentName}.`);
    this.writeStore(store);

    const session = this.issueSessionToken(parentName, autoLockMinutes);
    return {
      ok: true,
      status: 200,
      token: session.token,
      expiresAt: session.expiresAt,
      recoveryCode,
    };
  }

  private checkLockout(store: ServerSecurityStore): number {
    const remainingMs = store.lockedUntil - Date.now();
    return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
  }

  private recordFailure(store: ServerSecurityStore, type: string, detail: string): {
    failedAttempts: number;
    lockoutRemainingSeconds: number;
  } {
    const now = Date.now();
    const stale = store.lastFailedAt > 0 && now - store.lastFailedAt > 30 * 60 * 1000 && store.lockedUntil <= now;
    store.failedAttempts = (stale ? 0 : store.failedAttempts) + 1;
    store.lastFailedAt = now;

    if (store.failedAttempts >= 5) {
      const durationMs =
        store.failedAttempts >= 10
          ? 10 * 60 * 1000
          : store.failedAttempts >= 8
            ? 5 * 60 * 1000
            : 60 * 1000;
      store.lockedUntil = now + durationMs;
      this.appendAudit(
        store,
        'parent_lockout_triggered',
        false,
        `${detail} — Lockout active for ${Math.ceil(durationMs / 1000)}s after ${store.failedAttempts} failures.`
      );
    } else {
      this.appendAudit(store, type, false, detail);
    }

    this.writeStore(store);
    return {
      failedAttempts: store.failedAttempts,
      lockoutRemainingSeconds: this.checkLockout(store),
    };
  }

  public authenticateParent(params: {
    secret: string;
  }): {
    ok: boolean;
    status: number;
    error?: string;
    token?: string;
    expiresAt?: number;
    parentName?: string;
    recoveryQuestion?: string;
    autoLockMinutes?: number;
    lockoutRemainingSeconds?: number;
    failedAttempts?: number;
  } {
    const store = this.readStore();
    if (!store.account) {
      return {
        ok: false,
        status: 404,
        error: 'Parent account has not been set up yet. Complete first-time setup first.',
      };
    }

    const lockedSec = this.checkLockout(store);
    if (lockedSec > 0) {
      return {
        ok: false,
        status: 429,
        error: `Too many failed attempts. Please wait ${lockedSec} seconds before trying again.`,
        lockoutRemainingSeconds: lockedSec,
        failedAttempts: store.failedAttempts,
      };
    }

    const secret = (params.secret || '').trim();
    if (!secret) {
      return { ok: false, status: 400, error: 'Parent Password is required.' };
    }

    const targetHash = store.account.parentPasswordHash || store.account.parentPinHash;
    const valid = verifySecretCompatibleServer(secret, targetHash);

    if (!valid) {
      const fail = this.recordFailure(
        store,
        'parent_login_failed',
        'Failed Parent Password authentication attempt.'
      );
      return {
        ok: false,
        status: fail.lockoutRemainingSeconds > 0 ? 429 : 401,
        error:
          fail.lockoutRemainingSeconds > 0
            ? `Too many failed attempts. Locked for ${fail.lockoutRemainingSeconds} seconds.`
            : 'Incorrect Parent Password.',
        lockoutRemainingSeconds: fail.lockoutRemainingSeconds,
        failedAttempts: fail.failedAttempts,
      };
    }

    store.failedAttempts = 0;
    store.lockedUntil = 0;
    this.appendAudit(
      store,
      'parent_login_success',
      true,
      'Parent authenticated successfully via Password.'
    );
    this.writeStore(store);

    const session = this.issueSessionToken(store.account.parentName, store.account.autoLockMinutes);
    return {
      ok: true,
      status: 200,
      token: session.token,
      expiresAt: session.expiresAt,
      parentName: store.account.parentName,
      recoveryQuestion: store.account.recoveryQuestion,
      autoLockMinutes: store.account.autoLockMinutes,
    };
  }

  /**
   * DEVELOPMENT / TESTING MODE ONLY.
   * Caller MUST verify NODE_ENV !== 'production' before invoking.
   * Issues a valid local session for an already-configured Parent account so developers/testers
   * are not forced to re-enter passwords on every refresh/restart during local testing.
   */
  public issueDevTestingSession(): {
    ok: boolean;
    status: number;
    error?: string;
    token?: string;
    expiresAt?: number;
    parentName?: string;
    recoveryQuestion?: string;
    autoLockMinutes?: number;
  } {
    const store = this.readStore();
    if (!store.account) {
      return {
        ok: false,
        status: 404,
        error: 'Parent account has not been set up yet.',
      };
    }
    const session = this.issueSessionToken(store.account.parentName, store.account.autoLockMinutes);
    return {
      ok: true,
      status: 200,
      token: session.token,
      expiresAt: session.expiresAt,
      parentName: store.account.parentName,
      recoveryQuestion: store.account.recoveryQuestion,
      autoLockMinutes: store.account.autoLockMinutes,
    };
  }

  public verifyPasswordOnly(password: string): { ok: boolean; error?: string; lockoutRemainingSeconds?: number } {
    const store = this.readStore();
    if (!store.account) {
      return { ok: false, error: 'Parent account is not configured.' };
    }
    const lockedSec = this.checkLockout(store);
    if (lockedSec > 0) {
      return {
        ok: false,
        error: `Account temporarily locked. Try again in ${lockedSec} seconds.`,
        lockoutRemainingSeconds: lockedSec,
      };
    }
    const targetHash = store.account.parentPasswordHash || store.account.parentPinHash;
    const ok = verifySecretCompatibleServer(password, targetHash);
    if (!ok) {
      const fail = this.recordFailure(store, 'parent_login_failed', 'Failed Parent Password verification.');
      return {
        ok: false,
        error:
          fail.lockoutRemainingSeconds > 0
            ? `Too many wrong password attempts. Locked for ${fail.lockoutRemainingSeconds} seconds.`
            : 'Incorrect Parent Password.',
        lockoutRemainingSeconds: fail.lockoutRemainingSeconds,
      };
    }
    store.failedAttempts = 0;
    store.lockedUntil = 0;
    this.appendAudit(store, 'parent_login_success', true, 'Parent Password verified for sensitive operation.');
    this.writeStore(store);
    return { ok: true };
  }

  public recoverCredentials(params: {
    method: 'recovery_code' | 'security_question';
    proof: string;
    newPassword: string;
  }): {
    ok: boolean;
    status: number;
    error?: string;
    newRecoveryCode?: string;
  } {
    const store = this.readStore();
    if (!store.account) {
      return { ok: false, status: 404, error: 'No Parent account exists.' };
    }

    const lockedSec = this.checkLockout(store);
    if (lockedSec > 0) {
      return {
        ok: false,
        status: 429,
        error: `Temporarily locked. Wait ${lockedSec} seconds.`,
      };
    }

    const rawProof = (params.proof || '').trim();
    const proof = rawProof.toLowerCase().replace(/\s+/g, ' ');
    if (!proof) {
      return { ok: false, status: 400, error: 'Recovery proof is required.' };
    }

    const verified =
      params.method === 'recovery_code'
        ? verifySecretCompatibleServer(proof, store.account.recoveryCodeHash)
        : verifySecretCompatibleServer(proof, store.account.recoveryAnswerHash);

    if (!verified) {
      this.recordFailure(store, 'parent_recovery_failed', `Failed Parent recovery attempt via ${params.method}.`);
      return {
        ok: false,
        status: 401,
        error: 'Recovery verification failed. Please check your answer or recovery code.',
      };
    }

    if (!params.newPassword) {
      return { ok: false, status: 400, error: 'Provide a new strong Parent Password.' };
    }

    const passErr = validateStrongPasswordServer(params.newPassword);
    if (passErr) return { ok: false, status: 400, error: passErr };

    store.account.parentPasswordHash = hashSecretServer(params.newPassword);
    store.account.version = 3;

    let newRecoveryCode: string | undefined;
    if (params.method === 'recovery_code') {
      newRecoveryCode = generateServerRecoveryCode();
      store.account.recoveryCodeHash = hashSecretServer(newRecoveryCode.toLowerCase());
    }

    store.account.updatedAt = Date.now();
    store.failedAttempts = 0;
    store.lockedUntil = 0;
    this.revokeAllSessions();
    this.appendAudit(store, 'parent_recovery_success', true, `Parent Password securely recovered via ${params.method}.`);
    this.writeStore(store);

    return { ok: true, status: 200, newRecoveryCode };
  }

  public updateSecuritySettings(params: {
    currentSecret: string;
    newPassword?: string;
    autoLockMinutes?: number;
    rotateRecoveryCode?: boolean;
    recoveryQuestion?: string;
    recoveryAnswer?: string;
  }): {
    ok: boolean;
    status: number;
    error?: string;
    newRecoveryCode?: string;
  } {
    const store = this.readStore();
    if (!store.account) {
      return { ok: false, status: 404, error: 'No Parent account configured.' };
    }

    const targetHash = store.account.parentPasswordHash || store.account.parentPinHash;
    const secretOk = verifySecretCompatibleServer(params.currentSecret, targetHash);
    if (!secretOk) {
      return { ok: false, status: 401, error: 'Current Parent Password is incorrect.' };
    }

    if (params.newPassword) {
      const passErr = validateStrongPasswordServer(params.newPassword);
      if (passErr) return { ok: false, status: 400, error: passErr };
      store.account.parentPasswordHash = hashSecretServer(params.newPassword);
      store.account.version = 3;
      this.appendAudit(store, 'parent_password_changed', true, 'Parent Login Password changed.');
    }

    if (params.recoveryQuestion && params.recoveryAnswer) {
      const q = params.recoveryQuestion.trim().slice(0, 180);
      const a = params.recoveryAnswer.trim().toLowerCase().replace(/\s+/g, ' ');
      if (q.length < 4 || a.length < 2) {
        return { ok: false, status: 400, error: 'Valid recovery question and answer (at least 2 chars) are required.' };
      }
      store.account.recoveryQuestion = q;
      store.account.recoveryAnswerHash = hashSecretServer(a);
      this.appendAudit(store, 'security_settings_updated', true, 'Parent security recovery question updated.');
    }

    if (typeof params.autoLockMinutes === 'number' && Number.isFinite(params.autoLockMinutes)) {
      store.account.autoLockMinutes = Math.max(5, Math.min(60, Math.round(params.autoLockMinutes)));
      this.appendAudit(
        store,
        'security_settings_updated',
        true,
        `Parent Auto-Lock timeout updated to ${store.account.autoLockMinutes} minutes.`
      );
    }

    let newRecoveryCode: string | undefined;
    if (params.rotateRecoveryCode) {
      newRecoveryCode = generateServerRecoveryCode();
      store.account.recoveryCodeHash = hashSecretServer(newRecoveryCode.toLowerCase());
      this.appendAudit(store, 'security_settings_updated', true, 'New Parent Recovery Code generated.');
    }

    store.account.updatedAt = Date.now();
    this.writeStore(store);
    return { ok: true, status: 200, newRecoveryCode };
  }

  public resetDeviceAccount(currentSecret: string): {
    ok: boolean;
    status: number;
    error?: string;
  } {
    const store = this.readStore();
    if (!store.account) {
      this.revokeAllSessions();
      return { ok: true, status: 200 };
    }

    const lockedSec = this.checkLockout(store);
    if (lockedSec > 0) {
      return {
        ok: false,
        status: 429,
        error: `Temporarily locked. Wait ${lockedSec} seconds.`,
      };
    }

    const targetHash = store.account.parentPasswordHash || store.account.parentPinHash;
    const passOk = verifySecretCompatibleServer(currentSecret, targetHash);
    const codeOk = verifySecretCompatibleServer(
      (currentSecret || '').trim().toLowerCase(),
      store.account.recoveryCodeHash
    );
    if (!passOk && !codeOk) {
      this.recordFailure(store, 'parent_reset_denied', 'Failed Parent Password check for device reset.');
      return {
        ok: false,
        status: 401,
        error: 'वर्तमान अभिभावक पासवर्ड मिलेन। (Current Parent Password is incorrect.)',
      };
    }

    this.revokeAllSessions();
    for (const filePath of [this.storePath, `${this.storePath}.bak`]) {
      try {
        if (fs.existsSync(filePath)) fs.rmSync(filePath, { force: true });
      } catch {
        // ignore cleanup error
      }
    }
    return { ok: true, status: 200 };
  }

  public logAuditEvent(type: string, success: boolean, message: string): void {
    const store = this.readStore();
    this.appendAudit(store, type, success, message);
    this.writeStore(store);
  }
}
