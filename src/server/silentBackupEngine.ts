import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export type SilentBackupTrigger =
  | 'startup_retry'
  | 'periodic'
  | 'data_change'
  | 'shutdown'
  | 'suspend'
  | 'manual';

export interface SilentBackupSummary {
  hasAccount: boolean;
  parentName: string | null;
  students: number;
  classrooms: number;
  subjects: number;
  books: number;
  chapters: number;
  assignments: number;
  examAttempts: number;
  studySessions: number;
  customQa: number;
  pdfs: number;
  hasCdcState: boolean;
  hasAmmaParaProgress: boolean;
}

export interface SilentBackupManifest {
  backupId: string;
  createdAt: string;
  trigger: SilentBackupTrigger;
  sha256: string;
  payloadFingerprint: string;
  byteSize: number;
  verified: boolean;
  summary: SilentBackupSummary;
}

export interface FailedBackupRecord {
  backupId: string;
  failedAt: string;
  trigger: SilentBackupTrigger;
  reason: string;
  quarantinedPath: string;
}

export interface SilentBackupIndex {
  version: 1;
  lastVerifiedBackupId: string | null;
  lastVerifiedAt: string | null;
  lastVerifiedSha256: string | null;
  lastPayloadFingerprint: string | null;
  pendingRetry: boolean;
  lastFailureReason: string | null;
  lastFailureAt: string | null;
  retryCount: number;
  verifiedBackups: SilentBackupManifest[];
  failedBackups: FailedBackupRecord[];
}

export interface PersistentParentSetupRecord {
  version: 1;
  setupCompleted: true;
  setupCompletedAt: string;
  updatedAt: string;
  parentName: string;
  permissionsGranted: true;
  autoBackupEnabled: true;
  account: Record<string, unknown>;
  sha256: string;
}

export interface SilentBackupSaveResult {
  ok: boolean;
  verified: boolean;
  skippedUnchanged?: boolean;
  backupId?: string;
  sha256?: string;
  createdAt?: string;
  pendingRetry: boolean;
  error?: string;
  manifest?: SilentBackupManifest;
}

const MAX_VERIFIED_SNAPSHOTS = 20;
const MAX_FAILED_RECORDS = 20;

function sha256Buffer(buf: Buffer): string {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function resolveSafeChild(baseDir: string, childName: string): string | null {
  const cleaned = (childName || '').trim();
  if (!cleaned || cleaned.includes('/') || cleaned.includes('\\') || cleaned.includes('..') || cleaned.includes('\0')) {
    return null;
  }
  const resolvedBase = path.resolve(baseDir);
  const target = path.resolve(resolvedBase, cleaned);
  if (!target.startsWith(resolvedBase + path.sep)) {
    return null;
  }
  return target;
}

/**
 * Atomic file write with fsync + .bak preservation so a sudden power cut
 * NEVER leaves a truncated or zero-byte state/backup file.
 */
export function atomicWriteFileWithSync(
  targetPath: string,
  content: string | Buffer,
  options?: { mode?: number; keepBackupCopy?: boolean }
): void {
  const dir = path.dirname(targetPath);
  fs.mkdirSync(dir, { recursive: true });
  const buf = typeof content === 'string' ? Buffer.from(content, 'utf8') : content;
  const tmpPath = `${targetPath}.tmp-${process.pid}-${crypto.randomBytes(4).toString('hex')}`;

  const fd = fs.openSync(tmpPath, 'w', options?.mode ?? 0o600);
  try {
    fs.writeFileSync(fd, buf);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }

  if (options?.keepBackupCopy && fs.existsSync(targetPath)) {
    try {
      const bakPath = `${targetPath}.bak`;
      const bakTmp = `${bakPath}.tmp-${process.pid}`;
      const existing = fs.readFileSync(targetPath);
      const bfd = fs.openSync(bakTmp, 'w', options?.mode ?? 0o600);
      try {
        fs.writeFileSync(bfd, existing);
        fs.fsyncSync(bfd);
      } finally {
        fs.closeSync(bfd);
      }
      fs.renameSync(bakTmp, bakPath);
    } catch {
      // Never block primary atomic rename if .bak copy fails
    }
  }

  fs.renameSync(tmpPath, targetPath);
}

function readJsonWithBakFallback<T>(filePath: string): T | null {
  for (const candidate of [filePath, `${filePath}.bak`]) {
    if (!fs.existsSync(candidate)) continue;
    try {
      const raw = fs.readFileSync(candidate, 'utf8');
      if (!raw.trim()) continue;
      return JSON.parse(raw) as T;
    } catch {
      // Try .bak fallback
    }
  }
  return null;
}

function computePayloadFingerprint(payload: Record<string, unknown>): string {
  const clone: Record<string, unknown> = { ...payload };
  delete clone.exportedAt;
  return sha256Buffer(Buffer.from(JSON.stringify(clone), 'utf8'));
}

function summarizePayload(payload: Record<string, unknown>): SilentBackupSummary {
  const acc =
    payload.account && typeof payload.account === 'object'
      ? (payload.account as Record<string, unknown>)
      : null;
  const pdfObj =
    payload.pdfFilesBase64 && typeof payload.pdfFilesBase64 === 'object'
      ? (payload.pdfFilesBase64 as Record<string, unknown>)
      : null;
  const localSnap =
    payload.localStateSnapshot && typeof payload.localStateSnapshot === 'object'
      ? (payload.localStateSnapshot as Record<string, unknown>)
      : null;

  return {
    hasAccount: Boolean(acc),
    parentName: acc && typeof acc.parentName === 'string' ? acc.parentName : null,
    students: Array.isArray(payload.studentProfiles) ? payload.studentProfiles.length : 0,
    classrooms: Array.isArray(payload.classrooms) ? payload.classrooms.length : 0,
    subjects: Array.isArray(payload.subjects) ? payload.subjects.length : 0,
    books: Array.isArray(payload.books) ? payload.books.length : 0,
    chapters: Array.isArray(payload.chapters) ? payload.chapters.length : 0,
    assignments: Array.isArray(payload.assignments) ? payload.assignments.length : 0,
    examAttempts: Array.isArray(payload.examAttempts) ? payload.examAttempts.length : 0,
    studySessions: Array.isArray(payload.studySessions) ? payload.studySessions.length : 0,
    customQa: Array.isArray(payload.customQa) ? payload.customQa.length : 0,
    pdfs: pdfObj ? Object.keys(pdfObj).length : 0,
    hasCdcState: Boolean(payload.cdcLearningState),
    hasAmmaParaProgress: Boolean(localSnap?.ammaParaProgressRaw),
  };
}

function validateBackupPayloadShape(payload: unknown): payload is Record<string, unknown> {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return false;
  const p = payload as Record<string, unknown>;
  const validApp = p.appName === 'MY SMART SCHOOL' || p.appName === 'MY SMART SCHOOL AI';
  const validSchema = p.schemaVersion === 1 || p.schemaVersion === 2;
  return validApp && validSchema;
}

export class SilentBackupEngine {
  public readonly persistentDataDir: string;
  public readonly autoBackupsDir: string;
  public readonly snapshotsDir: string;
  public readonly stagingDir: string;
  public readonly failedDir: string;
  public readonly indexPath: string;
  public readonly setupStatePath: string;

  constructor(persistentDataDir: string) {
    this.persistentDataDir = path.resolve(persistentDataDir);
    this.autoBackupsDir = path.join(this.persistentDataDir, 'auto-backups');
    this.snapshotsDir = path.join(this.autoBackupsDir, 'snapshots');
    this.stagingDir = path.join(this.autoBackupsDir, 'staging');
    this.failedDir = path.join(this.autoBackupsDir, 'failed');
    this.indexPath = path.join(this.autoBackupsDir, 'index.json');
    this.setupStatePath = path.join(this.persistentDataDir, 'parent-setup-state.json');

    for (const dir of [
      this.persistentDataDir,
      this.autoBackupsDir,
      this.snapshotsDir,
      this.stagingDir,
      this.failedDir,
    ]) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Automatically detect & quarantine any incomplete backup left by sudden power loss / crash
    this.recoverInterruptedStaging();
  }

  private defaultIndex(): SilentBackupIndex {
    return {
      version: 1,
      lastVerifiedBackupId: null,
      lastVerifiedAt: null,
      lastVerifiedSha256: null,
      lastPayloadFingerprint: null,
      pendingRetry: false,
      lastFailureReason: null,
      lastFailureAt: null,
      retryCount: 0,
      verifiedBackups: [],
      failedBackups: [],
    };
  }

  public readIndex(): SilentBackupIndex {
    const parsed = readJsonWithBakFallback<Partial<SilentBackupIndex>>(this.indexPath);
    if (!parsed) return this.defaultIndex();
    return {
      version: 1,
      lastVerifiedBackupId:
        typeof parsed.lastVerifiedBackupId === 'string' ? parsed.lastVerifiedBackupId : null,
      lastVerifiedAt: typeof parsed.lastVerifiedAt === 'string' ? parsed.lastVerifiedAt : null,
      lastVerifiedSha256:
        typeof parsed.lastVerifiedSha256 === 'string' ? parsed.lastVerifiedSha256 : null,
      lastPayloadFingerprint:
        typeof parsed.lastPayloadFingerprint === 'string' ? parsed.lastPayloadFingerprint : null,
      pendingRetry: Boolean(parsed.pendingRetry),
      lastFailureReason:
        typeof parsed.lastFailureReason === 'string' ? parsed.lastFailureReason : null,
      lastFailureAt: typeof parsed.lastFailureAt === 'string' ? parsed.lastFailureAt : null,
      retryCount: typeof parsed.retryCount === 'number' ? parsed.retryCount : 0,
      verifiedBackups: Array.isArray(parsed.verifiedBackups) ? parsed.verifiedBackups : [],
      failedBackups: Array.isArray(parsed.failedBackups) ? parsed.failedBackups : [],
    };
  }

  private writeIndex(index: SilentBackupIndex): void {
    atomicWriteFileWithSync(this.indexPath, JSON.stringify(index, null, 2), {
      keepBackupCopy: true,
    });
  }

  /**
   * Scans staging/ on startup for any half-written backup interrupted by sudden power cut or crash.
   * Quarantines it safely in failed/ WITHOUT touching any verified snapshots, and sets pendingRetry=true.
   */
  public recoverInterruptedStaging(): number {
    if (!fs.existsSync(this.stagingDir)) return 0;
    const entries = fs.readdirSync(this.stagingDir, { withFileTypes: true });
    if (entries.length === 0) return 0;

    const index = this.readIndex();
    let recoveredCount = 0;

    for (const ent of entries) {
      const src = resolveSafeChild(this.stagingDir, ent.name);
      if (!src) continue;
      const failId = `interrupted_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;
      const dest = path.join(this.failedDir, failId);
      try {
        fs.renameSync(src, dest);
        atomicWriteFileWithSync(
          path.join(dest, 'failure-reason.json'),
          JSON.stringify(
            {
              backupId: failId,
              originalStagingName: ent.name,
              failedAt: new Date().toISOString(),
              reason: 'Interrupted backup detected after unexpected shutdown or power failure.',
            },
            null,
            2
          )
        );
        index.failedBackups.unshift({
          backupId: failId,
          failedAt: new Date().toISOString(),
          trigger: 'shutdown',
          reason: 'Interrupted backup detected after unexpected shutdown or power failure.',
          quarantinedPath: dest,
        });
        recoveredCount++;
      } catch {
        // Leave intact if locked; still flag pendingRetry
      }
    }

    if (recoveredCount > 0) {
      index.failedBackups = index.failedBackups.slice(0, MAX_FAILED_RECORDS);
      index.pendingRetry = true;
      index.lastFailureReason =
        'Previous backup was interrupted (power cut / crash). Scheduled for automatic retry.';
      index.lastFailureAt = new Date().toISOString();
      this.writeIndex(index);
    }
    return recoveredCount;
  }

  /**
   * Atomically saves a verified silent backup snapshot.
   * Existing verified backups are NEVER overwritten or deleted on failure.
   */
  public saveVerifiedBackup(
    payload: unknown,
    options?: {
      trigger?: SilentBackupTrigger;
      skipIfUnchanged?: boolean;
      forceVerifyFailureForTest?: boolean;
    }
  ): SilentBackupSaveResult {
    const trigger: SilentBackupTrigger = options?.trigger || 'periodic';
    const index = this.readIndex();

    if (!validateBackupPayloadShape(payload)) {
      const reason = 'Invalid backup payload structure.';
      index.pendingRetry = true;
      index.lastFailureReason = reason;
      index.lastFailureAt = new Date().toISOString();
      index.retryCount = (index.retryCount || 0) + 1;
      this.writeIndex(index);
      return { ok: false, verified: false, pendingRetry: true, error: reason };
    }

    const fingerprint = computePayloadFingerprint(payload);
    if (
      options?.skipIfUnchanged &&
      !index.pendingRetry &&
      index.lastVerifiedBackupId &&
      index.lastPayloadFingerprint === fingerprint
    ) {
      const existingDir = resolveSafeChild(this.snapshotsDir, index.lastVerifiedBackupId);
      if (existingDir && fs.existsSync(path.join(existingDir, 'snapshot.json'))) {
        return {
          ok: true,
          verified: true,
          skippedUnchanged: true,
          backupId: index.lastVerifiedBackupId,
          sha256: index.lastVerifiedSha256 || undefined,
          createdAt: index.lastVerifiedAt || undefined,
          pendingRetry: false,
        };
      }
    }

    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupId = `sbkp_${stamp}_${crypto.randomBytes(3).toString('hex')}`;
    const stagePath = path.join(this.stagingDir, `${backupId}.tmp`);
    const finalPath = path.join(this.snapshotsDir, backupId);

    try {
      fs.mkdirSync(stagePath, { recursive: true });

      const serialized = JSON.stringify(payload);
      const expectedBuf = Buffer.from(serialized, 'utf8');
      const expectedSha = sha256Buffer(expectedBuf);
      const snapshotStageFile = path.join(stagePath, 'snapshot.json');

      atomicWriteFileWithSync(snapshotStageFile, expectedBuf);

      // Immediate disk read-back SHA-256 verification before finalizing
      const readBackBuf = fs.readFileSync(snapshotStageFile);
      const actualSha = options?.forceVerifyFailureForTest
        ? '0000000000000000000000000000000000000000000000000000000000000000'
        : sha256Buffer(readBackBuf);

      if (actualSha !== expectedSha || readBackBuf.length !== expectedBuf.length) {
        throw new Error('Disk read-back SHA-256 verification failed for staged backup.');
      }

      const createdAt = new Date().toISOString();
      const manifest: SilentBackupManifest = {
        backupId,
        createdAt,
        trigger,
        sha256: expectedSha,
        payloadFingerprint: fingerprint,
        byteSize: expectedBuf.length,
        verified: true,
        summary: summarizePayload(payload),
      };

      const manifestStageFile = path.join(stagePath, 'manifest.json');
      atomicWriteFileWithSync(manifestStageFile, JSON.stringify(manifest, null, 2));

      // Verify manifest readable & matches
      const verifiedManifest = JSON.parse(
        fs.readFileSync(manifestStageFile, 'utf8')
      ) as SilentBackupManifest;
      if (verifiedManifest.sha256 !== expectedSha || !verifiedManifest.verified) {
        throw new Error('Staged manifest verification failed.');
      }

      // Atomic commit into snapshots/ — existing snapshots remain 100% untouched
      fs.renameSync(stagePath, finalPath);

      // Update index atomically
      const nextVerified = [manifest, ...index.verifiedBackups];
      // Prune ONLY oldest snapshots beyond MAX_VERIFIED_SNAPSHOTS (never deleting the latest verified snapshot)
      const kept: SilentBackupManifest[] = [];
      for (let i = 0; i < nextVerified.length; i++) {
        const entry = nextVerified[i];
        if (i < MAX_VERIFIED_SNAPSHOTS) {
          kept.push(entry);
        } else {
          const oldDir = resolveSafeChild(this.snapshotsDir, entry.backupId);
          if (oldDir && entry.backupId !== backupId && fs.existsSync(oldDir)) {
            try {
              fs.rmSync(oldDir, { recursive: true, force: true });
            } catch {
              // ignore retention cleanup error
            }
          }
        }
      }

      const nextIndex: SilentBackupIndex = {
        ...index,
        lastVerifiedBackupId: backupId,
        lastVerifiedAt: createdAt,
        lastVerifiedSha256: expectedSha,
        lastPayloadFingerprint: fingerprint,
        pendingRetry: false,
        lastFailureReason: null,
        lastFailureAt: null,
        retryCount: 0,
        verifiedBackups: kept,
      };
      this.writeIndex(nextIndex);

      // Also mirror durable one-time Parent Setup record if account exists and setup is not yet saved
      if (payload.account && typeof payload.account === 'object') {
        this.saveParentSetupState(payload.account as Record<string, unknown>, {
          preserveExistingIfAlreadySet: true,
        });
      }

      return {
        ok: true,
        verified: true,
        backupId,
        sha256: expectedSha,
        createdAt,
        pendingRetry: false,
        manifest,
      };
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Silent backup failed.';
      const quarantineDir = path.join(this.failedDir, backupId);
      try {
        if (fs.existsSync(stagePath)) {
          fs.renameSync(stagePath, quarantineDir);
        } else {
          fs.mkdirSync(quarantineDir, { recursive: true });
        }
        atomicWriteFileWithSync(
          path.join(quarantineDir, 'failure-reason.json'),
          JSON.stringify(
            {
              backupId,
              failedAt: new Date().toISOString(),
              trigger,
              reason,
            },
            null,
            2
          )
        );
      } catch {
        // Never allow quarantine error to delete old backups
      }

      // Preserve all existing verifiedBackups untouched; mark pendingRetry=true for automatic next retry
      const failedAt = new Date().toISOString();
      const nextIndex: SilentBackupIndex = {
        ...index,
        pendingRetry: true,
        lastFailureReason: reason,
        lastFailureAt: failedAt,
        retryCount: (index.retryCount || 0) + 1,
        failedBackups: [
          {
            backupId,
            failedAt,
            trigger,
            reason,
            quarantinedPath: quarantineDir,
          },
          ...index.failedBackups,
        ].slice(0, MAX_FAILED_RECORDS),
      };
      this.writeIndex(nextIndex);

      return {
        ok: false,
        verified: false,
        backupId,
        pendingRetry: true,
        error: reason,
      };
    }
  }

  /**
   * Verifies a specific backup folder on disk by recomputing SHA-256 of snapshot.json.
   */
  public verifySnapshotOnDisk(backupId: string): {
    valid: boolean;
    manifest?: SilentBackupManifest;
    payload?: Record<string, unknown>;
    error?: string;
  } {
    const dir = resolveSafeChild(this.snapshotsDir, backupId);
    if (!dir || !fs.existsSync(dir)) {
      return { valid: false, error: 'Backup snapshot folder not found.' };
    }
    const manifestFile = path.join(dir, 'manifest.json');
    const snapshotFile = path.join(dir, 'snapshot.json');
    if (!fs.existsSync(manifestFile) || !fs.existsSync(snapshotFile)) {
      return { valid: false, error: 'Backup manifest or snapshot file is missing.' };
    }
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8')) as SilentBackupManifest;
      const rawBuf = fs.readFileSync(snapshotFile);
      const actualSha = sha256Buffer(rawBuf);
      if (!manifest.sha256 || actualSha !== manifest.sha256) {
        return { valid: false, error: 'Backup SHA-256 integrity verification failed.' };
      }
      const payload = JSON.parse(rawBuf.toString('utf8')) as Record<string, unknown>;
      if (!validateBackupPayloadShape(payload)) {
        return { valid: false, error: 'Backup payload format is invalid.' };
      }
      return { valid: true, manifest, payload };
    } catch (err) {
      return {
        valid: false,
        error: err instanceof Error ? err.message : 'Unable to parse backup snapshot.',
      };
    }
  }

  /**
   * Loads & verifies the latest intact backup (or a specific backupId).
   * If the newest snapshot is somehow corrupted on disk, safely falls back to the previous intact verified backup!
   */
  public loadVerifiedBackup(backupId?: string): {
    ok: boolean;
    backupId?: string;
    manifest?: SilentBackupManifest;
    payload?: Record<string, unknown>;
    error?: string;
  } {
    if (backupId) {
      const check = this.verifySnapshotOnDisk(backupId);
      if (!check.valid || !check.payload) {
        return { ok: false, error: check.error || 'Backup integrity verification failed.' };
      }
      return {
        ok: true,
        backupId,
        manifest: check.manifest,
        payload: check.payload,
      };
    }

    const index = this.readIndex();
    const candidates: string[] = [];
    if (index.lastVerifiedBackupId) candidates.push(index.lastVerifiedBackupId);
    for (const item of index.verifiedBackups) {
      if (!candidates.includes(item.backupId)) candidates.push(item.backupId);
    }

    // Also discover any verified snapshot folders on disk even if index.json was missing
    if (fs.existsSync(this.snapshotsDir)) {
      const dirs = fs
        .readdirSync(this.snapshotsDir, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
        .sort()
        .reverse();
      for (const name of dirs) {
        if (!candidates.includes(name)) candidates.push(name);
      }
    }

    for (const id of candidates) {
      const check = this.verifySnapshotOnDisk(id);
      if (check.valid && check.payload) {
        return {
          ok: true,
          backupId: id,
          manifest: check.manifest,
          payload: check.payload,
        };
      }
    }

    return { ok: false, error: 'No verified automatic backup found yet.' };
  }

  public getStatus(): {
    persistentDataDir: string;
    autoBackupsDir: string;
    lastVerifiedBackupId: string | null;
    lastVerifiedAt: string | null;
    lastVerifiedSha256: string | null;
    pendingRetry: boolean;
    lastFailureReason: string | null;
    lastFailureAt: string | null;
    retryCount: number;
    verifiedCount: number;
    failedCount: number;
    verifiedBackups: SilentBackupManifest[];
    setupCompleted: boolean;
    setupParentName: string | null;
  } {
    const index = this.readIndex();
    const setup = this.readParentSetupState();
    return {
      persistentDataDir: this.persistentDataDir,
      autoBackupsDir: this.autoBackupsDir,
      lastVerifiedBackupId: index.lastVerifiedBackupId,
      lastVerifiedAt: index.lastVerifiedAt,
      lastVerifiedSha256: index.lastVerifiedSha256,
      pendingRetry: index.pendingRetry,
      lastFailureReason: index.lastFailureReason,
      lastFailureAt: index.lastFailureAt,
      retryCount: index.retryCount,
      verifiedCount: index.verifiedBackups.length,
      failedCount: index.failedBackups.length,
      verifiedBackups: index.verifiedBackups,
      setupCompleted: Boolean(setup?.setupCompleted),
      setupParentName: setup?.parentName || null,
    };
  }

  /**
   * Saves one-time Parental Setup state durably outside the app install directory.
   * Never downgrades or clears an already completed setup.
   */
  public saveParentSetupState(
    accountRecord: Record<string, unknown>,
    options?: { preserveExistingIfAlreadySet?: boolean }
  ): PersistentParentSetupRecord | null {
    if (!accountRecord || typeof accountRecord !== 'object') return null;
    const parentName =
      typeof accountRecord.parentName === 'string' ? accountRecord.parentName.trim() : '';
    const hasHash =
      typeof accountRecord.parentPasswordHash === 'string' &&
      accountRecord.parentPasswordHash.trim().length > 0;

    if (!parentName || !hasHash) return null;

    const existing = this.readParentSetupState();
    if (existing && options?.preserveExistingIfAlreadySet) {
      return existing;
    }

    const sanitizedAccount: Record<string, unknown> = {
      ...accountRecord,
      id: 'primary',
      parentName,
      setupCompleted: true,
    };

    const nowIso = new Date().toISOString();
    const body = {
      version: 1 as const,
      setupCompleted: true as const,
      setupCompletedAt: existing?.setupCompletedAt || nowIso,
      updatedAt: nowIso,
      parentName,
      permissionsGranted: true as const,
      autoBackupEnabled: true as const,
      account: sanitizedAccount,
    };
    const sha256 = sha256Buffer(Buffer.from(JSON.stringify(body), 'utf8'));
    const fullRecord: PersistentParentSetupRecord = { ...body, sha256 };

    atomicWriteFileWithSync(this.setupStatePath, JSON.stringify(fullRecord, null, 2), {
      mode: 0o600,
      keepBackupCopy: true,
    });
    return fullRecord;
  }

  public readParentSetupState(): PersistentParentSetupRecord | null {
    const parsed = readJsonWithBakFallback<PersistentParentSetupRecord>(this.setupStatePath);
    if (!parsed || !parsed.setupCompleted || !parsed.account || typeof parsed.account !== 'object') {
      return null;
    }
    const { sha256, ...rest } = parsed;
    if (sha256) {
      const expected = sha256Buffer(Buffer.from(JSON.stringify(rest), 'utf8'));
      if (expected !== sha256) {
        // Try .bak directly if primary was tampered/corrupted
        try {
          const bakRaw = fs.readFileSync(`${this.setupStatePath}.bak`, 'utf8');
          const bakParsed = JSON.parse(bakRaw) as PersistentParentSetupRecord;
          const { sha256: bakSha, ...bakRest } = bakParsed;
          if (bakSha && sha256Buffer(Buffer.from(JSON.stringify(bakRest), 'utf8')) === bakSha) {
            return bakParsed;
          }
        } catch {
          return null;
        }
        return null;
      }
    }
    return parsed;
  }

  public clearParentSetupState(): void {
    for (const filePath of [this.setupStatePath, `${this.setupStatePath}.bak`]) {
      try {
        if (fs.existsSync(filePath)) fs.rmSync(filePath, { force: true });
      } catch {
        // ignore cleanup error
      }
    }
  }
}
