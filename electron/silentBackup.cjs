const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const MAX_VERIFIED_SNAPSHOTS = 20;
const MAX_FAILED_RECORDS = 20;

function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function resolveSafeChild(baseDir, childName) {
  const cleaned = typeof childName === 'string' ? childName.trim() : '';
  if (
    !cleaned ||
    cleaned.includes('/') ||
    cleaned.includes('\\') ||
    cleaned.includes('..') ||
    cleaned.includes('\0')
  ) {
    return null;
  }
  const resolvedBase = path.resolve(baseDir);
  const target = path.resolve(resolvedBase, cleaned);
  if (!target.startsWith(resolvedBase + path.sep)) {
    return null;
  }
  return target;
}

function atomicWriteFileWithSync(targetPath, content, options = {}) {
  const dir = path.dirname(targetPath);
  fs.mkdirSync(dir, { recursive: true });
  const buf = typeof content === 'string' ? Buffer.from(content, 'utf8') : content;
  const tmpPath = `${targetPath}.tmp-${process.pid}-${crypto.randomBytes(4).toString('hex')}`;

  const fd = fs.openSync(tmpPath, 'w', options.mode || 0o600);
  try {
    fs.writeFileSync(fd, buf);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }

  if (options.keepBackupCopy && fs.existsSync(targetPath)) {
    try {
      const bakPath = `${targetPath}.bak`;
      const bakTmp = `${bakPath}.tmp-${process.pid}`;
      const existing = fs.readFileSync(targetPath);
      const bfd = fs.openSync(bakTmp, 'w', options.mode || 0o600);
      try {
        fs.writeFileSync(bfd, existing);
        fs.fsyncSync(bfd);
      } finally {
        fs.closeSync(bfd);
      }
      fs.renameSync(bakTmp, bakPath);
    } catch {
      // Do not block primary atomic rename
    }
  }

  fs.renameSync(tmpPath, targetPath);
}

function readJsonWithBakFallback(filePath) {
  for (const candidate of [filePath, `${filePath}.bak`]) {
    if (!fs.existsSync(candidate)) continue;
    try {
      const raw = fs.readFileSync(candidate, 'utf8');
      if (!raw.trim()) continue;
      return JSON.parse(raw);
    } catch {
      // Try .bak fallback
    }
  }
  return null;
}

function validateBackupPayloadShape(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return false;
  const validApp =
    payload.appName === 'MY SMART SCHOOL' || payload.appName === 'MY SMART SCHOOL AI';
  const validSchema = payload.schemaVersion === 1 || payload.schemaVersion === 2;
  return validApp && validSchema;
}

function computePayloadFingerprint(payload) {
  const clone = { ...payload };
  delete clone.exportedAt;
  return sha256Buffer(Buffer.from(JSON.stringify(clone), 'utf8'));
}

function summarizePayload(payload) {
  const acc = payload.account && typeof payload.account === 'object' ? payload.account : null;
  const pdfObj =
    payload.pdfFilesBase64 && typeof payload.pdfFilesBase64 === 'object'
      ? payload.pdfFilesBase64
      : null;
  const localSnap =
    payload.localStateSnapshot && typeof payload.localStateSnapshot === 'object'
      ? payload.localStateSnapshot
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
    hasAmmaParaProgress: Boolean(localSnap && localSnap.ammaParaProgressRaw),
  };
}

class ElectronSilentBackupManager {
  constructor(persistentDataDir) {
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

    this.recoverInterruptedStaging();
  }

  defaultIndex() {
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

  readIndex() {
    const parsed = readJsonWithBakFallback(this.indexPath);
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

  writeIndex(index) {
    atomicWriteFileWithSync(this.indexPath, JSON.stringify(index, null, 2), {
      keepBackupCopy: true,
    });
  }

  recoverInterruptedStaging() {
    if (!fs.existsSync(this.stagingDir)) return 0;
    const entries = fs.readdirSync(this.stagingDir, { withFileTypes: true });
    if (entries.length === 0) return 0;

    const index = this.readIndex();
    let recovered = 0;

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
        recovered++;
      } catch {
        // Leave intact if locked
      }
    }

    if (recovered > 0) {
      index.failedBackups = index.failedBackups.slice(0, MAX_FAILED_RECORDS);
      index.pendingRetry = true;
      index.lastFailureReason =
        'Previous backup was interrupted (power cut / crash). Scheduled for automatic retry.';
      index.lastFailureAt = new Date().toISOString();
      this.writeIndex(index);
    }
    return recovered;
  }

  markPendingRetry(reason) {
    const index = this.readIndex();
    index.pendingRetry = true;
    index.lastFailureReason = String(reason || 'Shutdown backup did not complete in time.');
    index.lastFailureAt = new Date().toISOString();
    index.retryCount = (index.retryCount || 0) + 1;
    this.writeIndex(index);
  }

  saveVerifiedBackup(payload, options = {}) {
    const trigger = options.trigger || 'periodic';
    const index = this.readIndex();

    if (!validateBackupPayloadShape(payload)) {
      const reason = 'Invalid backup payload structure.';
      this.markPendingRetry(reason);
      return { ok: false, verified: false, pendingRetry: true, error: reason };
    }

    const fingerprint = computePayloadFingerprint(payload);
    if (
      options.skipIfUnchanged &&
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

      const readBackBuf = fs.readFileSync(snapshotStageFile);
      const actualSha = sha256Buffer(readBackBuf);
      if (actualSha !== expectedSha || readBackBuf.length !== expectedBuf.length) {
        throw new Error('Disk read-back SHA-256 verification failed.');
      }

      const createdAt = new Date().toISOString();
      const manifest = {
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

      const verifiedManifest = JSON.parse(fs.readFileSync(manifestStageFile, 'utf8'));
      if (verifiedManifest.sha256 !== expectedSha || !verifiedManifest.verified) {
        throw new Error('Staged manifest verification failed.');
      }

      fs.renameSync(stagePath, finalPath);

      const nextVerified = [manifest, ...index.verifiedBackups];
      const kept = [];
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
              // ignore cleanup errors
            }
          }
        }
      }

      this.writeIndex({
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
      });

      if (payload.account && typeof payload.account === 'object') {
        this.saveParentSetupState(payload.account, { preserveExistingIfAlreadySet: true });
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
        // Never touch old verified backups
      }

      const failedAt = new Date().toISOString();
      this.writeIndex({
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
      });

      return {
        ok: false,
        verified: false,
        backupId,
        pendingRetry: true,
        error: reason,
      };
    }
  }

  verifySnapshotOnDisk(backupId) {
    const dir = resolveSafeChild(this.snapshotsDir, backupId);
    if (!dir || !fs.existsSync(dir)) {
      return { valid: false, error: 'Backup snapshot folder not found.' };
    }
    const manifestFile = path.join(dir, 'manifest.json');
    const snapshotFile = path.join(dir, 'snapshot.json');
    if (!fs.existsSync(manifestFile) || !fs.existsSync(snapshotFile)) {
      return { valid: false, error: 'Backup manifest or snapshot file missing.' };
    }
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
      const rawBuf = fs.readFileSync(snapshotFile);
      const actualSha = sha256Buffer(rawBuf);
      if (!manifest.sha256 || actualSha !== manifest.sha256) {
        return { valid: false, error: 'Backup SHA-256 verification failed.' };
      }
      const payload = JSON.parse(rawBuf.toString('utf8'));
      if (!validateBackupPayloadShape(payload)) {
        return { valid: false, error: 'Invalid backup payload.' };
      }
      return { valid: true, manifest, payload };
    } catch (err) {
      return { valid: false, error: err instanceof Error ? err.message : 'Corrupted backup.' };
    }
  }

  loadVerifiedBackup(backupId) {
    if (backupId) {
      const check = this.verifySnapshotOnDisk(backupId);
      if (!check.valid || !check.payload) {
        return { ok: false, error: check.error };
      }
      return { ok: true, backupId, manifest: check.manifest, payload: check.payload };
    }

    const index = this.readIndex();
    const candidates = [];
    if (index.lastVerifiedBackupId) candidates.push(index.lastVerifiedBackupId);
    for (const item of index.verifiedBackups) {
      if (!candidates.includes(item.backupId)) candidates.push(item.backupId);
    }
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
        return { ok: true, backupId: id, manifest: check.manifest, payload: check.payload };
      }
    }
    return { ok: false, error: 'No verified automatic backup found yet.' };
  }

  getStatus() {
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
      setupCompleted: Boolean(setup && setup.setupCompleted),
      setupParentName: setup ? setup.parentName : null,
    };
  }

  saveParentSetupState(accountRecord, options = {}) {
    if (!accountRecord || typeof accountRecord !== 'object') return null;
    const parentName =
      typeof accountRecord.parentName === 'string' ? accountRecord.parentName.trim() : '';
    const hasHash =
      typeof accountRecord.parentPasswordHash === 'string' &&
      accountRecord.parentPasswordHash.trim().length > 0;
    if (!parentName || !hasHash) return null;

    const existing = this.readParentSetupState();
    if (existing && options.preserveExistingIfAlreadySet) {
      return existing;
    }

    const sanitizedAccount = {
      ...accountRecord,
      id: 'primary',
      parentName,
      setupCompleted: true,
    };

    const nowIso = new Date().toISOString();
    const body = {
      version: 1,
      setupCompleted: true,
      setupCompletedAt: (existing && existing.setupCompletedAt) || nowIso,
      updatedAt: nowIso,
      parentName,
      permissionsGranted: true,
      autoBackupEnabled: true,
      account: sanitizedAccount,
    };
    const sha256 = sha256Buffer(Buffer.from(JSON.stringify(body), 'utf8'));
    const fullRecord = { ...body, sha256 };

    atomicWriteFileWithSync(this.setupStatePath, JSON.stringify(fullRecord, null, 2), {
      mode: 0o600,
      keepBackupCopy: true,
    });
    return fullRecord;
  }

  readParentSetupState() {
    const parsed = readJsonWithBakFallback(this.setupStatePath);
    if (!parsed || !parsed.setupCompleted || !parsed.account || typeof parsed.account !== 'object') {
      return null;
    }
    const { sha256, ...rest } = parsed;
    if (sha256) {
      const expected = sha256Buffer(Buffer.from(JSON.stringify(rest), 'utf8'));
      if (expected !== sha256) {
        try {
          const bakRaw = fs.readFileSync(`${this.setupStatePath}.bak`, 'utf8');
          const bakParsed = JSON.parse(bakRaw);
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
}

module.exports = {
  ElectronSilentBackupManager,
  atomicWriteFileWithSync,
};
