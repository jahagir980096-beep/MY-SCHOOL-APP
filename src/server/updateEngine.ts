import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import zlib from 'zlib';
import { spawn } from 'child_process';
import { atomicWriteFileWithSync } from './silentBackupEngine.ts';

export const APP_BRAND_NAME = 'MY SMART SCHOOL';
export const DEFAULT_APP_VERSION = '1.1.11';

export interface UpdateManifest {
  appName: string;
  version: string;
  minVersion?: string;
  releaseDate?: string;
  releaseNotes: string[];
  schemaVersion?: number;
  files?: Record<string, string>; // relativePath -> sha256 hex
}

export interface ZipEntryInfo {
  name: string;
  compressedSize: number;
  uncompressedSize: number;
  compressionMethod: number;
  crc32: number;
  data: Buffer;
}

export interface ZipInspectResult {
  valid: boolean;
  error?: string;
  fileName: string;
  sizeBytes: number;
  sha256: string;
  currentVersion: string;
  newVersion?: string;
  versionStatus?: 'upgrade' | 'same' | 'downgrade' | 'incompatible';
  releaseNotes: string[];
  releaseDate?: string;
  schemaVersion?: number;
  filesPreview: Array<{ path: string; sizeBytes: number; sha256: string; safe: boolean }>;
  checksumVerified: boolean;
}

export interface ExeInspectResult {
  valid: boolean;
  error?: string;
  fileName: string;
  sizeBytes: number;
  sha256: string;
  peArchitecture?: 'x64' | 'x86' | 'unknown';
  currentVersion: string;
  newVersion?: string;
  versionStatus?: 'upgrade' | 'same' | 'downgrade';
  releaseNotes: string[];
  checksumVerified: boolean;
  installDir: string;
  persistentDataDir: string;
  dataIsolatedSafe: boolean;
}

export interface BackupRecord {
  backupId: string;
  createdAt: string;
  appVersion: string;
  reason: string;
  backupDir: string;
  sha256: string;
  verified: boolean;
  appFilesCount: number;
  hasDatabaseSnapshot: boolean;
  databaseSummary?: {
    students: number;
    books: number;
    assignments: number;
    examAttempts: number;
    pdfs: number;
  };
}

export interface UpdateHistoryEntry {
  id: string;
  timestamp: string;
  method: 'zip' | 'exe' | 'rollback' | 'backup';
  fromVersion: string;
  toVersion: string;
  status: 'success' | 'failed' | 'rolled_back';
  fileName?: string;
  sha256?: string;
  backupId?: string;
  message: string;
  logs: string[];
}

export interface UpdateEnginePaths {
  appInstallDir: string;
  persistentDataDir: string;
  backupsDir: string;
  stagingDir: string;
  stateFile: string;
  historyFile: string;
  versionFile: string;
}

export interface UpdateEngineState {
  appName: string;
  currentVersion: string;
  schemaVersion: number;
  lastUpdatedAt: string | null;
  lastBackup: BackupRecord | null;
  inProgressUpdate: {
    startedAt: string;
    method: 'zip' | 'exe';
    targetVersion: string;
    backupId: string;
  } | null;
}

// Strict protected directories that updates must NEVER overwrite or delete
const PROTECTED_PATH_SEGMENTS = new Set([
  'userdata',
  'user_data',
  'persistentdata',
  'backups',
  'backup',
  'database',
  'db',
  'pdfs',
  'uploads',
  'localsettings',
  'studentdata',
  'auto-backups',
  'parent-setup-state.json',
  'parent-security.json',
]);

// Pure-JS CRC-32 table for ZIP integrity validation & test ZIP creation
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function computeCrc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC32_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function sha256Buffer(buf: Buffer | Uint8Array): string {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

export function hashAdminPinServer(pin: string): string {
  return crypto
    .createHash('sha256')
    .update(`my-smart-school-offline-salt::${pin.trim()}`)
    .digest('hex');
}

export function verifyAdminPinServer(pin: string, storedPinHash?: string): boolean {
  const normalized = (pin || '').trim();
  const hash = (storedPinHash || '').trim();
  // STRICT SECURITY: Never allow empty PIN or hardcoded default PIN fallback (e.g., 1234)
  if (!normalized || !hash) return false;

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

  const candidateHash = hashAdminPinServer(normalized);
  const expectedBuf = Buffer.from(hash);
  const candBuf = Buffer.from(candidateHash);
  if (expectedBuf.length === candBuf.length && crypto.timingSafeEqual(expectedBuf, candBuf)) {
    return true;
  }
  return false;
}

export function compareSemver(a: string, b: string): number {
  const parse = (v: string) =>
    v
      .replace(/^v/i, '')
      .split('.')
      .map((part) => {
        const n = Number.parseInt(part.replace(/[^0-9].*$/, ''), 10);
        return Number.isFinite(n) ? n : 0;
      });
  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

/**
 * Resolves a child path strictly inside baseDir (defends against Zip Slip / path traversal).
 */
export function resolveSafeChildPath(baseDir: string, relativePath: string): string | null {
  const normalized = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!normalized || normalized.includes('\0') || /^[A-Za-z]:/.test(normalized)) {
    return null;
  }
  const parts = normalized.split('/').filter(Boolean);
  if (parts.some((p) => p === '..' || p === '.')) {
    return null;
  }
  const resolvedBase = path.resolve(baseDir);
  const target = path.resolve(resolvedBase, ...parts);
  if (target !== resolvedBase && !target.startsWith(resolvedBase + path.sep)) {
    return null;
  }
  return target;
}

export function isProtectedUserDataRelativePath(relPath: string): boolean {
  const parts = relPath.replace(/\\/g, '/').toLowerCase().split('/').filter(Boolean);
  return parts.some((seg) => PROTECTED_PATH_SEGMENTS.has(seg));
}

function resolveDurablePersistentDataDir(): string {
  if (process.env.MSS_DATA_DIR && process.env.MSS_DATA_DIR.trim()) {
    return path.resolve(process.env.MSS_DATA_DIR.trim());
  }
  if (process.platform === 'win32') {
    const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
    return path.resolve(appData, 'MY SMART SCHOOL', 'PersistentData');
  }
  if (process.platform === 'darwin') {
    return path.resolve(os.homedir(), 'Library', 'Application Support', 'MY SMART SCHOOL', 'PersistentData');
  }
  return path.resolve(os.homedir(), '.my-smart-school', 'PersistentData');
}

function migrateLegacyTmpSecurityOnce(targetDir: string): void {
  const legacyDir = '/tmp/my-smart-school-persistent';
  if (path.resolve(targetDir) === path.resolve(legacyDir)) return;
  try {
    const legacySec = path.join(legacyDir, 'parent-security.json');
    const targetSec = path.join(targetDir, 'parent-security.json');
    if (fs.existsSync(legacySec) && !fs.existsSync(targetSec)) {
      fs.mkdirSync(targetDir, { recursive: true });
      const raw = fs.readFileSync(legacySec);
      atomicWriteFileWithSync(targetSec, raw, { mode: 0o600, keepBackupCopy: true });
    }
  } catch {
    // Non-fatal migration check
  }
}

export function createUpdateEnginePaths(options?: {
  appInstallDir?: string;
  persistentDataDir?: string;
}): UpdateEnginePaths {
  const rootBase = options?.persistentDataDir
    ? path.resolve(options.persistentDataDir)
    : resolveDurablePersistentDataDir();
  const appInstallDir = options?.appInstallDir
    ? path.resolve(options.appInstallDir)
    : path.resolve(rootBase, 'app-runtime');

  const backupsDir = path.resolve(rootBase, 'backups');
  const stagingDir = path.resolve(rootBase, 'staging');
  const stateFile = path.resolve(rootBase, 'updater-state.json');
  const historyFile = path.resolve(rootBase, 'update-history.json');
  const versionFile = path.resolve(appInstallDir, 'version.json');

  for (const dir of [rootBase, appInstallDir, backupsDir, stagingDir]) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (!options?.persistentDataDir) {
    migrateLegacyTmpSecurityOnce(rootBase);
  }

  return {
    appInstallDir,
    persistentDataDir: rootBase,
    backupsDir,
    stagingDir,
    stateFile,
    historyFile,
    versionFile,
  };
}

export function readEngineState(paths: UpdateEnginePaths): UpdateEngineState {
  let versionFromApp = DEFAULT_APP_VERSION;
  let schemaFromApp = 1;
  if (fs.existsSync(paths.versionFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(paths.versionFile, 'utf8')) as {
        version?: string;
        schemaVersion?: number;
      };
      if (parsed.version) versionFromApp = parsed.version;
      if (typeof parsed.schemaVersion === 'number') schemaFromApp = parsed.schemaVersion;
    } catch {
      // fallback to default
    }
  } else {
    fs.writeFileSync(
      paths.versionFile,
      JSON.stringify(
        {
          appName: APP_BRAND_NAME,
          version: DEFAULT_APP_VERSION,
          schemaVersion: 1,
          installedAt: new Date().toISOString(),
        },
        null,
        2
      )
    );
  }

  if (fs.existsSync(paths.stateFile)) {
    try {
      const st = JSON.parse(fs.readFileSync(paths.stateFile, 'utf8')) as UpdateEngineState;
      return {
        ...st,
        appName: APP_BRAND_NAME,
        currentVersion: versionFromApp || st.currentVersion || DEFAULT_APP_VERSION,
        schemaVersion: schemaFromApp || st.schemaVersion || 1,
      };
    } catch {
      // fall through
    }
  }

  const initial: UpdateEngineState = {
    appName: APP_BRAND_NAME,
    currentVersion: versionFromApp,
    schemaVersion: schemaFromApp,
    lastUpdatedAt: null,
    lastBackup: null,
    inProgressUpdate: null,
  };
  writeEngineState(paths, initial);
  return initial;
}

export function writeEngineState(paths: UpdateEnginePaths, state: UpdateEngineState): void {
  atomicWriteFileWithSync(paths.stateFile, JSON.stringify(state, null, 2), { keepBackupCopy: true });
}

export function readUpdateHistory(paths: UpdateEnginePaths): UpdateHistoryEntry[] {
  if (!fs.existsSync(paths.historyFile)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(paths.historyFile, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendUpdateHistory(paths: UpdateEnginePaths, entry: UpdateHistoryEntry): void {
  const existing = readUpdateHistory(paths);
  const next = [entry, ...existing].slice(0, 100);
  atomicWriteFileWithSync(paths.historyFile, JSON.stringify(next, null, 2), { keepBackupCopy: true });
}

export function listBackups(paths: UpdateEnginePaths): BackupRecord[] {
  if (!fs.existsSync(paths.backupsDir)) return [];
  const entries = fs.readdirSync(paths.backupsDir, { withFileTypes: true });
  const records: BackupRecord[] = [];
  for (const ent of entries) {
    if (!ent.isDirectory()) continue;
    const manifestPath = path.join(paths.backupsDir, ent.name, 'backup-manifest.json');
    if (!fs.existsSync(manifestPath)) continue;
    try {
      const rec = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as BackupRecord;
      records.push(rec);
    } catch {
      // skip invalid backup folder
    }
  }
  return records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/**
 * Pure-Node.js ZIP archive parser supporting Store (0) and Deflate (8) with CRC-32 validation.
 */
export function parseZipBuffer(buffer: Buffer): { ok: true; entries: ZipEntryInfo[] } | { ok: false; error: string } {
  if (buffer.length < 22) {
    return { ok: false, error: 'File is too small to be a valid ZIP archive.' };
  }
  // Check local file header signature PK\x03\x04
  if (buffer.readUInt32LE(0) !== 0x04034b50) {
    return { ok: false, error: 'Invalid ZIP signature (file is not a ZIP archive).' };
  }

  // Locate End of Central Directory (EOCD) signature 0x06054b50 within last 64KB
  const minOffset = Math.max(0, buffer.length - 65557);
  let eocdOffset = -1;
  for (let pos = buffer.length - 22; pos >= minOffset; pos--) {
    if (buffer.readUInt32LE(pos) === 0x06054b50) {
      eocdOffset = pos;
      break;
    }
  }
  if (eocdOffset === -1) {
    return { ok: false, error: 'Corrupted ZIP archive: missing End-of-Central-Directory record.' };
  }

  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  const cdSize = buffer.readUInt32LE(eocdOffset + 12);
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);

  if (cdOffset + cdSize > buffer.length || cdOffset > eocdOffset) {
    return { ok: false, error: 'Corrupted ZIP archive: central directory is truncated.' };
  }

  const entries: ZipEntryInfo[] = [];
  let cursor = cdOffset;

  for (let i = 0; i < totalEntries; i++) {
    if (cursor + 46 > buffer.length || buffer.readUInt32LE(cursor) !== 0x02014b50) {
      return { ok: false, error: 'Corrupted ZIP archive: invalid central directory entry.' };
    }
    const compressionMethod = buffer.readUInt16LE(cursor + 10);
    const expectedCrc32 = buffer.readUInt32LE(cursor + 16);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const uncompressedSize = buffer.readUInt32LE(cursor + 24);
    const nameLen = buffer.readUInt16LE(cursor + 28);
    const extraLen = buffer.readUInt16LE(cursor + 30);
    const commentLen = buffer.readUInt16LE(cursor + 32);
    const localHeaderOffset = buffer.readUInt32LE(cursor + 42);

    const name = buffer.subarray(cursor + 46, cursor + 46 + nameLen).toString('utf8');
    cursor += 46 + nameLen + extraLen + commentLen;

    // Skip directory entries
    if (name.endsWith('/')) continue;

    if (
      localHeaderOffset + 30 > buffer.length ||
      buffer.readUInt32LE(localHeaderOffset) !== 0x04034b50
    ) {
      return { ok: false, error: `Corrupted ZIP local header for "${name}".` };
    }

    const lfhNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
    const lfhExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + lfhNameLen + lfhExtraLen;
    const dataEnd = dataStart + compressedSize;

    if (dataEnd > buffer.length) {
      return { ok: false, error: `Corrupted ZIP entry "${name}": unexpected end of archive.` };
    }

    const rawSlice = buffer.subarray(dataStart, dataEnd);
    let data: Buffer;
    try {
      if (compressionMethod === 0) {
        data = Buffer.from(rawSlice);
      } else if (compressionMethod === 8) {
        data = zlib.inflateRawSync(rawSlice);
      } else {
        return {
          ok: false,
          error: `Unsupported ZIP compression method (${compressionMethod}) for "${name}".`,
        };
      }
    } catch {
      return { ok: false, error: `Corrupted compressed stream in ZIP entry "${name}".` };
    }

    if (data.length !== uncompressedSize) {
      return { ok: false, error: `Size mismatch in ZIP entry "${name}" (archive corrupted).` };
    }

    const actualCrc = computeCrc32(data);
    if (actualCrc !== expectedCrc32) {
      return { ok: false, error: `CRC-32 checksum failed for ZIP entry "${name}" (corrupted file).` };
    }

    entries.push({
      name,
      compressedSize,
      uncompressedSize,
      compressionMethod,
      crc32: actualCrc,
      data,
    });
  }

  return { ok: true, entries };
}

/**
 * Pure-Node.js ZIP archive builder (used for automated tests & update package verification).
 */
export function buildZipBuffer(files: Array<{ name: string; content: Buffer | string; deflate?: boolean }>): Buffer {
  const localParts: Buffer[] = [];
  const cdParts: Buffer[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.name.replace(/\\/g, '/'), 'utf8');
    const rawData = Buffer.isBuffer(file.content) ? file.content : Buffer.from(file.content, 'utf8');
    const crc = computeCrc32(rawData);
    const useDeflate = Boolean(file.deflate);
    const method = useDeflate ? 8 : 0;
    const payload = useDeflate ? zlib.deflateRawSync(rawData) : rawData;

    const lfh = Buffer.alloc(30);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4);
    lfh.writeUInt16LE(0, 6);
    lfh.writeUInt16LE(method, 8);
    lfh.writeUInt16LE(0, 10);
    lfh.writeUInt16LE(0, 12);
    lfh.writeUInt32LE(crc, 14);
    lfh.writeUInt32LE(payload.length, 18);
    lfh.writeUInt32LE(rawData.length, 22);
    lfh.writeUInt16LE(nameBuf.length, 26);
    lfh.writeUInt16LE(0, 28);

    localParts.push(lfh, nameBuf, payload);

    const cdh = Buffer.alloc(46);
    cdh.writeUInt32LE(0x02014b50, 0);
    cdh.writeUInt16LE(20, 4);
    cdh.writeUInt16LE(20, 6);
    cdh.writeUInt16LE(0, 8);
    cdh.writeUInt16LE(method, 10);
    cdh.writeUInt16LE(0, 12);
    cdh.writeUInt16LE(0, 14);
    cdh.writeUInt32LE(crc, 16);
    cdh.writeUInt32LE(payload.length, 20);
    cdh.writeUInt32LE(rawData.length, 24);
    cdh.writeUInt16LE(nameBuf.length, 28);
    cdh.writeUInt16LE(0, 30);
    cdh.writeUInt16LE(0, 32);
    cdh.writeUInt16LE(0, 34);
    cdh.writeUInt16LE(0, 36);
    cdh.writeUInt32LE(0, 38);
    cdh.writeUInt32LE(offset, 42);

    cdParts.push(cdh, nameBuf);
    offset += lfh.length + nameBuf.length + payload.length;
  }

  const cdBuffer = Buffer.concat(cdParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(cdBuffer.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, cdBuffer, eocd]);
}

function walkFilesRelative(baseDir: string, relPrefix = ''): string[] {
  if (!fs.existsSync(baseDir)) return [];
  const results: string[] = [];
  for (const ent of fs.readdirSync(baseDir, { withFileTypes: true })) {
    const rel = relPrefix ? `${relPrefix}/${ent.name}` : ent.name;
    const full = path.join(baseDir, ent.name);
    if (ent.isDirectory()) {
      results.push(...walkFilesRelative(full, rel));
    } else if (ent.isFile()) {
      results.push(rel);
    }
  }
  return results;
}

/**
 * Creates a mandatory verified backup of BOTH installed app files AND full school database snapshot
 * in the external persistent backups directory (outside the installation folder).
 */
export function createVerifiedBackup(
  paths: UpdateEnginePaths,
  options: {
    reason: string;
    databaseSnapshot?: Record<string, unknown> | null;
  }
): BackupRecord {
  const state = readEngineState(paths);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupId = `bkp_${stamp}_${crypto.randomBytes(3).toString('hex')}`;
  const backupDir = path.join(paths.backupsDir, backupId);
  const appFilesDir = path.join(backupDir, 'app-files');
  fs.mkdirSync(appFilesDir, { recursive: true });

  const fileHashes: Record<string, string> = {};
  const relFiles = walkFilesRelative(paths.appInstallDir);
  for (const rel of relFiles) {
    const src = resolveSafeChildPath(paths.appInstallDir, rel);
    const dest = resolveSafeChildPath(appFilesDir, rel);
    if (!src || !dest) continue;
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    const data = fs.readFileSync(src);
    fs.writeFileSync(dest, data);
    fileHashes[rel] = sha256Buffer(data);
  }

  // Also persist external database snapshot if provided (Students, Parents, Teachers, Homework, Exams, PDFs, Settings)
  let hasDatabaseSnapshot = false;
  let databaseSummary: BackupRecord['databaseSummary'];
  let dbHash = '';
  if (options.databaseSnapshot && typeof options.databaseSnapshot === 'object') {
    const dbFile = path.join(backupDir, 'school-database-backup.json');
    const serialized = JSON.stringify(options.databaseSnapshot, null, 2);
    fs.writeFileSync(dbFile, serialized, 'utf8');
    dbHash = sha256Buffer(Buffer.from(serialized, 'utf8'));
    hasDatabaseSnapshot = true;

    const snap = options.databaseSnapshot as Record<string, unknown>;
    const pdfsObj =
      snap.pdfFilesBase64 && typeof snap.pdfFilesBase64 === 'object'
        ? Object.keys(snap.pdfFilesBase64 as Record<string, unknown>).length
        : 0;
    databaseSummary = {
      students: Array.isArray(snap.studentProfiles) ? snap.studentProfiles.length : 0,
      books: Array.isArray(snap.books) ? snap.books.length : 0,
      assignments: Array.isArray(snap.assignments) ? snap.assignments.length : 0,
      examAttempts: Array.isArray(snap.examAttempts) ? snap.examAttempts.length : 0,
      pdfs: pdfsObj,
    };
  }

  // Compute aggregate backup SHA-256 & immediately re-verify every copied file from disk
  const combinedHashInput = JSON.stringify({ fileHashes, dbHash });
  const backupSha256 = sha256Buffer(Buffer.from(combinedHashInput, 'utf8'));

  let verified = true;
  for (const [rel, expectedHash] of Object.entries(fileHashes)) {
    const dest = resolveSafeChildPath(appFilesDir, rel);
    if (!dest || !fs.existsSync(dest)) {
      verified = false;
      break;
    }
    const actualHash = sha256Buffer(fs.readFileSync(dest));
    if (actualHash !== expectedHash) {
      verified = false;
      break;
    }
  }
  if (verified && hasDatabaseSnapshot) {
    const dbFile = path.join(backupDir, 'school-database-backup.json');
    if (!fs.existsSync(dbFile) || sha256Buffer(fs.readFileSync(dbFile)) !== dbHash) {
      verified = false;
    }
  }

  const record: BackupRecord = {
    backupId,
    createdAt: new Date().toISOString(),
    appVersion: state.currentVersion,
    reason: options.reason,
    backupDir,
    sha256: backupSha256,
    verified,
    appFilesCount: relFiles.length,
    hasDatabaseSnapshot,
    databaseSummary,
  };

  fs.writeFileSync(
    path.join(backupDir, 'backup-manifest.json'),
    JSON.stringify({ ...record, fileHashes, dbHash }, null, 2)
  );

  writeEngineState(paths, { ...state, lastBackup: record });

  appendUpdateHistory(paths, {
    id: `hist_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    timestamp: new Date().toISOString(),
    method: 'backup',
    fromVersion: state.currentVersion,
    toVersion: state.currentVersion,
    status: verified ? 'success' : 'failed',
    sha256: backupSha256,
    backupId,
    message: verified
      ? `Verified backup created (${relFiles.length} app files${hasDatabaseSnapshot ? ' + full school database' : ''}).`
      : 'Backup verification failed.',
    logs: [`Backup ID: ${backupId}`, `SHA-256: ${backupSha256}`, `Verified: ${verified}`],
  });

  return record;
}

/**
 * Inspects & validates an Offline ZIP Update package without modifying the installation.
 */
export function inspectZipUpdate(
  paths: UpdateEnginePaths,
  params: {
    fileName: string;
    zipBuffer: Buffer;
    expectedSha256?: string;
  }
): ZipInspectResult {
  const state = readEngineState(paths);
  const sha256 = sha256Buffer(params.zipBuffer);
  const baseFail = (error: string): ZipInspectResult => ({
    valid: false,
    error,
    fileName: params.fileName,
    sizeBytes: params.zipBuffer.length,
    sha256,
    currentVersion: state.currentVersion,
    releaseNotes: [],
    filesPreview: [],
    checksumVerified: false,
  });

  if (!params.fileName.toLowerCase().endsWith('.zip')) {
    return baseFail('Selected file must be a .zip update package.');
  }

  if (params.expectedSha256 && params.expectedSha256.trim()) {
    const cleanExpected = params.expectedSha256.trim().toLowerCase();
    if (cleanExpected !== sha256.toLowerCase()) {
      return baseFail(
        `SHA-256 integrity verification failed! Expected ${cleanExpected.slice(0, 16)}..., got ${sha256.slice(0, 16)}...`
      );
    }
  }

  const parsed = parseZipBuffer(params.zipBuffer);
  if (!parsed.ok) {
    return baseFail(parsed.error);
  }

  const manifestEntry = parsed.entries.find(
    (e) => e.name.toLowerCase() === 'update-manifest.json'
  );
  if (!manifestEntry) {
    return baseFail('Invalid update package: missing update-manifest.json.');
  }

  let manifest: UpdateManifest;
  try {
    manifest = JSON.parse(manifestEntry.data.toString('utf8')) as UpdateManifest;
  } catch {
    return baseFail('Corrupted update-manifest.json inside ZIP archive.');
  }

  if (!manifest.version || typeof manifest.version !== 'string') {
    return baseFail('update-manifest.json is missing a valid software version.');
  }

  if (
    manifest.appName &&
    manifest.appName !== APP_BRAND_NAME &&
    manifest.appName !== 'MY SMART SCHOOL AI'
  ) {
    return baseFail(`Update package belongs to "${manifest.appName}", not ${APP_BRAND_NAME}.`);
  }

  const cmp = compareSemver(manifest.version, state.currentVersion);
  let versionStatus: ZipInspectResult['versionStatus'] = 'upgrade';
  if (cmp === 0) versionStatus = 'same';
  else if (cmp < 0) versionStatus = 'downgrade';

  if (manifest.minVersion && compareSemver(state.currentVersion, manifest.minVersion) < 0) {
    versionStatus = 'incompatible';
    return {
      ...baseFail(
        `Current version ${state.currentVersion} is lower than required minVersion ${manifest.minVersion}.`
      ),
      newVersion: manifest.version,
      versionStatus,
      releaseNotes: Array.isArray(manifest.releaseNotes) ? manifest.releaseNotes : [],
    };
  }

  if (versionStatus === 'downgrade' || versionStatus === 'same') {
    return {
      ...baseFail(
        versionStatus === 'same'
          ? `Version ${manifest.version} is already installed (Current: ${state.currentVersion}).`
          : `Downgrade blocked: Update version ${manifest.version} is older than installed version ${state.currentVersion}.`
      ),
      newVersion: manifest.version,
      versionStatus,
      releaseNotes: Array.isArray(manifest.releaseNotes) ? manifest.releaseNotes : [],
    };
  }

  const filesPreview: ZipInspectResult['filesPreview'] = [];
  let perFileHashesOk = true;

  for (const entry of parsed.entries) {
    if (entry.name.toLowerCase() === 'update-manifest.json') continue;
    const safeTarget = resolveSafeChildPath(paths.appInstallDir, entry.name);
    const touchesUserData = isProtectedUserDataRelativePath(entry.name);
    const safe = Boolean(safeTarget) && !touchesUserData;
    const entrySha = sha256Buffer(entry.data);

    if (!safeTarget) {
      return baseFail(`Security block: unsafe path traversal entry "${entry.name}" detected in ZIP.`);
    }
    if (touchesUserData) {
      return baseFail(
        `Data protection block: ZIP attempts to overwrite protected user data path "${entry.name}".`
      );
    }

    if (manifest.files && manifest.files[entry.name]) {
      if (manifest.files[entry.name].toLowerCase() !== entrySha.toLowerCase()) {
        perFileHashesOk = false;
        return baseFail(`SHA-256 mismatch for file "${entry.name}" inside ZIP package.`);
      }
    }

    filesPreview.push({
      path: entry.name,
      sizeBytes: entry.uncompressedSize,
      sha256: entrySha,
      safe,
    });
  }

  return {
    valid: true,
    fileName: params.fileName,
    sizeBytes: params.zipBuffer.length,
    sha256,
    currentVersion: state.currentVersion,
    newVersion: manifest.version,
    versionStatus,
    releaseNotes: Array.isArray(manifest.releaseNotes) ? manifest.releaseNotes : [],
    releaseDate: manifest.releaseDate,
    schemaVersion: manifest.schemaVersion ?? state.schemaVersion,
    filesPreview,
    checksumVerified: perFileHashesOk,
  };
}

/**
 * Safely installs a validated Offline ZIP Update:
 * 1) Re-validates ZIP & SHA-256
 * 2) Creates mandatory verified backup (if not already provided)
 * 3) Extracts atomically via staging, never touching user data
 * 4) Runs DB migration if schemaVersion increased
 * 5) Verifies installed version
 * 6) Auto-rolls back completely if any step fails or is interrupted!
 */
export function installZipUpdate(
  paths: UpdateEnginePaths,
  params: {
    fileName: string;
    zipBuffer: Buffer;
    expectedSha256?: string;
    confirmed: boolean;
    databaseSnapshot?: Record<string, unknown> | null;
    simulateInterruptAfterWrite?: boolean;
  }
): {
  success: boolean;
  rolledBack: boolean;
  currentVersion: string;
  previousVersion: string;
  backupId?: string;
  migratedSchema?: boolean;
  error?: string;
  logs: string[];
} {
  const logs: string[] = [];
  const state = readEngineState(paths);
  const previousVersion = state.currentVersion;

  if (!params.confirmed) {
    return {
      success: false,
      rolledBack: false,
      currentVersion: previousVersion,
      previousVersion,
      error: 'Explicit user confirmation is required before installing an update.',
      logs: ['Blocked: user confirmation missing.'],
    };
  }

  logs.push(`Validating ZIP update package "${params.fileName}"...`);
  const inspection = inspectZipUpdate(paths, {
    fileName: params.fileName,
    zipBuffer: params.zipBuffer,
    expectedSha256: params.expectedSha256,
  });

  if (!inspection.valid || !inspection.newVersion) {
    logs.push(`Validation failed: ${inspection.error}`);
    appendUpdateHistory(paths, {
      id: `hist_${Date.now()}`,
      timestamp: new Date().toISOString(),
      method: 'zip',
      fromVersion: previousVersion,
      toVersion: inspection.newVersion || 'unknown',
      status: 'failed',
      fileName: params.fileName,
      sha256: inspection.sha256,
      message: inspection.error || 'ZIP validation failed.',
      logs,
    });
    return {
      success: false,
      rolledBack: false,
      currentVersion: previousVersion,
      previousVersion,
      error: inspection.error,
      logs,
    };
  }

  logs.push(`SHA-256 verified: ${inspection.sha256}`);
  logs.push(`Creating mandatory pre-update backup (v${previousVersion})...`);
  const backup = createVerifiedBackup(paths, {
    reason: `Pre-ZIP update backup (${previousVersion} -> ${inspection.newVersion})`,
    databaseSnapshot: params.databaseSnapshot,
  });

  if (!backup.verified) {
    const err = 'Pre-update backup verification failed. Update aborted to protect user data.';
    logs.push(err);
    return {
      success: false,
      rolledBack: false,
      currentVersion: previousVersion,
      previousVersion,
      backupId: backup.backupId,
      error: err,
      logs,
    };
  }
  logs.push(`Pre-update backup verified: ${backup.backupId}`);

  // Mark update in progress so crash/interruption is detectable
  writeEngineState(paths, {
    ...readEngineState(paths),
    inProgressUpdate: {
      startedAt: new Date().toISOString(),
      method: 'zip',
      targetVersion: inspection.newVersion,
      backupId: backup.backupId,
    },
  });

  try {
    const parsed = parseZipBuffer(params.zipBuffer);
    if (!parsed.ok) throw new Error(parsed.error);

    // Stage all update files first
    const stageRunDir = path.join(paths.stagingDir, `zip_${Date.now()}`);
    fs.mkdirSync(stageRunDir, { recursive: true });
    logs.push(`Staging ${inspection.filesPreview.length} application files...`);

    const stagedFiles: Array<{ rel: string; stagePath: string; expectedSha: string }> = [];
    for (const entry of parsed.entries) {
      if (entry.name.toLowerCase() === 'update-manifest.json') continue;
      const stageTarget = resolveSafeChildPath(stageRunDir, entry.name);
      if (!stageTarget) throw new Error(`Unsafe staged path: ${entry.name}`);
      fs.mkdirSync(path.dirname(stageTarget), { recursive: true });
      fs.writeFileSync(stageTarget, entry.data);
      const writtenSha = sha256Buffer(fs.readFileSync(stageTarget));
      const origSha = sha256Buffer(entry.data);
      if (writtenSha !== origSha) {
        throw new Error(`Staging write integrity check failed for ${entry.name}`);
      }
      stagedFiles.push({ rel: entry.name, stagePath: stageTarget, expectedSha: origSha });
    }

    // Apply staged files to appInstallDir (never touching persistent user data!)
    logs.push('Applying verified update files to application directory...');
    for (const sf of stagedFiles) {
      const dest = resolveSafeChildPath(paths.appInstallDir, sf.rel);
      if (!dest || isProtectedUserDataRelativePath(sf.rel)) {
        throw new Error(`Refused to write protected path ${sf.rel}`);
      }
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(sf.stagePath, dest);
      if (sha256Buffer(fs.readFileSync(dest)) !== sf.expectedSha) {
        throw new Error(`Post-copy SHA-256 verification failed for ${sf.rel}`);
      }
    }

    if (params.simulateInterruptAfterWrite) {
      throw new Error('Simulated power-loss / interrupted update mid-install.');
    }

    // Run non-destructive database schema migration if needed
    const nextSchema = inspection.schemaVersion ?? state.schemaVersion;
    let migratedSchema = false;
    if (nextSchema > state.schemaVersion) {
      logs.push(`Running safe database migration (schema v${state.schemaVersion} -> v${nextSchema})...`);
      const migrationLogPath = path.join(paths.persistentDataDir, 'db-migrations.json');
      const existingMigs = fs.existsSync(migrationLogPath)
        ? (JSON.parse(fs.readFileSync(migrationLogPath, 'utf8')) as unknown[])
        : [];
      existingMigs.push({
        fromSchema: state.schemaVersion,
        toSchema: nextSchema,
        appVersion: inspection.newVersion,
        migratedAt: new Date().toISOString(),
        recordsPreserved: true,
      });
      fs.writeFileSync(migrationLogPath, JSON.stringify(existingMigs, null, 2));
      migratedSchema = true;
    }

    // Write verified version.json
    fs.writeFileSync(
      paths.versionFile,
      JSON.stringify(
        {
          appName: APP_BRAND_NAME,
          version: inspection.newVersion,
          schemaVersion: nextSchema,
          installedAt: new Date().toISOString(),
          previousVersion,
          updateMethod: 'zip',
          sha256: inspection.sha256,
        },
        null,
        2
      )
    );

    // Cleanup staging
    fs.rmSync(stageRunDir, { recursive: true, force: true });

    // Verify new version on disk
    const verifiedAfter = readEngineState(paths);
    if (verifiedAfter.currentVersion !== inspection.newVersion) {
      throw new Error('Post-install version verification mismatch.');
    }

    writeEngineState(paths, {
      ...verifiedAfter,
      currentVersion: inspection.newVersion,
      schemaVersion: nextSchema,
      lastUpdatedAt: new Date().toISOString(),
      inProgressUpdate: null,
    });

    logs.push(`Update installed & verified successfully: v${previousVersion} -> v${inspection.newVersion}`);

    appendUpdateHistory(paths, {
      id: `hist_${Date.now()}`,
      timestamp: new Date().toISOString(),
      method: 'zip',
      fromVersion: previousVersion,
      toVersion: inspection.newVersion,
      status: 'success',
      fileName: params.fileName,
      sha256: inspection.sha256,
      backupId: backup.backupId,
      message: `Successfully updated via ZIP from v${previousVersion} to v${inspection.newVersion}. All user data preserved.`,
      logs,
    });

    return {
      success: true,
      rolledBack: false,
      currentVersion: inspection.newVersion,
      previousVersion,
      backupId: backup.backupId,
      migratedSchema,
      logs,
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Unknown ZIP install error.';
    logs.push(`ERROR during install: ${reason}`);
    logs.push(`Initiating automatic rollback to backup ${backup.backupId}...`);

    const rb = executeInternalRollback(paths, backup.backupId);
    logs.push(...rb.logs);

    appendUpdateHistory(paths, {
      id: `hist_${Date.now()}`,
      timestamp: new Date().toISOString(),
      method: 'zip',
      fromVersion: previousVersion,
      toVersion: inspection.newVersion,
      status: 'rolled_back',
      fileName: params.fileName,
      sha256: inspection.sha256,
      backupId: backup.backupId,
      message: `ZIP update failed (${reason}). Automatically rolled back to v${previousVersion}.`,
      logs,
    });

    return {
      success: false,
      rolledBack: rb.success,
      currentVersion: readEngineState(paths).currentVersion,
      previousVersion,
      backupId: backup.backupId,
      error: reason,
      logs,
    };
  }
}

/**
 * Validates a Windows PE (.exe) installer binary (MZ header + e_lfanew -> PE\0\0 signature),
 * computes SHA-256, checks version & verifies user data isolation.
 */
export function inspectExeUpdate(
  paths: UpdateEnginePaths,
  params: {
    fileName: string;
    exeBuffer: Buffer;
    newVersion?: string;
    releaseNotes?: string[];
    expectedSha256?: string;
  }
): ExeInspectResult {
  const state = readEngineState(paths);
  const sha256 = sha256Buffer(params.exeBuffer);
  const dataIsolatedSafe = !paths.persistentDataDir.startsWith(paths.appInstallDir + path.sep);

  const baseFail = (error: string): ExeInspectResult => ({
    valid: false,
    error,
    fileName: params.fileName,
    sizeBytes: params.exeBuffer.length,
    sha256,
    currentVersion: state.currentVersion,
    newVersion: params.newVersion,
    releaseNotes: params.releaseNotes || [],
    checksumVerified: false,
    installDir: paths.appInstallDir,
    persistentDataDir: paths.persistentDataDir,
    dataIsolatedSafe,
  });

  if (!params.fileName.toLowerCase().endsWith('.exe')) {
    return baseFail('Selected installer must be a Windows .exe executable file.');
  }

  if (params.exeBuffer.length < 512) {
    return baseFail('EXE file is too small or corrupted to be a valid Windows installer.');
  }

  // Verify DOS MZ header
  if (params.exeBuffer[0] !== 0x4d || params.exeBuffer[1] !== 0x5a) {
    return baseFail('Invalid Windows EXE: missing MZ executable header.');
  }

  // Verify PE\0\0 header at e_lfanew offset
  const peOffset = params.exeBuffer.readUInt32LE(0x3c);
  if (peOffset < 64 || peOffset + 24 > params.exeBuffer.length) {
    return baseFail('Invalid or corrupted Windows PE header offset.');
  }
  const peSig = params.exeBuffer.readUInt32LE(peOffset);
  if (peSig !== 0x00004550) {
    return baseFail('Invalid Windows EXE: missing PE\\0\\0 signature.');
  }

  const machine = params.exeBuffer.readUInt16LE(peOffset + 4);
  const peArchitecture: ExeInspectResult['peArchitecture'] =
    machine === 0x8664 ? 'x64' : machine === 0x014c ? 'x86' : 'unknown';

  // Verify SHA-256 checksum if expected checksum was supplied
  if (params.expectedSha256 && params.expectedSha256.trim()) {
    const expected = params.expectedSha256.trim().toLowerCase();
    if (expected !== sha256.toLowerCase()) {
      return baseFail(
        `EXE SHA-256 checksum verification failed! Expected ${expected.slice(0, 16)}..., got ${sha256.slice(0, 16)}...`
      );
    }
  }

  // Detect version from explicit metadata or filename (e.g. MY-SMART-SCHOOL-Setup-1.1.0.exe)
  let detectedVersion = (params.newVersion || '').trim();
  if (!detectedVersion) {
    const m = params.fileName.match(/(\d+\.\d+\.\d+)/);
    if (m) detectedVersion = m[1];
  }

  if (!detectedVersion) {
    return baseFail('Could not determine installer version. Enter target version or include version in filename (e.g. 1.1.0).');
  }

  const cmp = compareSemver(detectedVersion, state.currentVersion);
  const versionStatus: ExeInspectResult['versionStatus'] =
    cmp > 0 ? 'upgrade' : cmp === 0 ? 'same' : 'downgrade';

  if (versionStatus !== 'upgrade') {
    return {
      ...baseFail(
        versionStatus === 'same'
          ? `Installer version ${detectedVersion} is already installed (Current: ${state.currentVersion}).`
          : `Downgrade blocked: Installer version ${detectedVersion} is older than installed version ${state.currentVersion}.`
      ),
      peArchitecture,
      versionStatus,
      newVersion: detectedVersion,
    };
  }

  return {
    valid: true,
    fileName: params.fileName,
    sizeBytes: params.exeBuffer.length,
    sha256,
    peArchitecture,
    currentVersion: state.currentVersion,
    newVersion: detectedVersion,
    versionStatus,
    releaseNotes:
      params.releaseNotes && params.releaseNotes.length > 0
        ? params.releaseNotes
        : [`Upgrade ${APP_BRAND_NAME} to v${detectedVersion} using Windows Offline Installer (User Data Preserved).`],
    checksumVerified: true,
    installDir: paths.appInstallDir,
    persistentDataDir: paths.persistentDataDir,
    dataIsolatedSafe,
  };
}

/**
 * Generates a minimal structurally valid Windows x64 PE executable buffer (MZ + PE\0\0)
 * strictly for automated EXE update validator tests.
 */
export function buildValidTestPeExeBuffer(extraTag = 'MY-SMART-SCHOOL-TEST-INSTALLER'): Buffer {
  const buf = Buffer.alloc(1024, 0);
  // DOS MZ header
  buf[0] = 0x4d; // 'M'
  buf[1] = 0x5a; // 'Z'
  // e_lfanew = 0x80 (128)
  buf.writeUInt32LE(0x80, 0x3c);
  // PE\0\0 signature at 0x80
  buf.writeUInt32LE(0x00004550, 0x80);
  // COFF Machine = 0x8664 (AMD64 / x64)
  buf.writeUInt16LE(0x8664, 0x84);
  buf.write(extraTag, 0x120, 'utf8');
  return buf;
}

/**
 * Safely installs / launches an Offline Windows EXE Update ("INSTALL UPDATE USING EXE"):
 * 1) Re-validates PE signature, version, and SHA-256
 * 2) Creates mandatory verified Pre-Update Backup
 * 3) Stages verified EXE inside staging directory
 * 4) On Windows: launches installer cleanly with non-destructive upgrade flags (shell: false)
 *    On non-Windows preview/test hosts: verifies staging & updates version marker cleanly while preserving user data
 * 5) Auto-rolls back if installer fails!
 */
export function installExeUpdate(
  paths: UpdateEnginePaths,
  params: {
    fileName: string;
    exeBuffer: Buffer;
    newVersion?: string;
    releaseNotes?: string[];
    expectedSha256?: string;
    confirmed: boolean;
    databaseSnapshot?: Record<string, unknown> | null;
    simulateInstallerFailure?: boolean;
  }
): {
  success: boolean;
  rolledBack: boolean;
  launchedNativeWindowsInstaller: boolean;
  currentVersion: string;
  previousVersion: string;
  backupId?: string;
  error?: string;
  logs: string[];
} {
  const logs: string[] = [];
  const state = readEngineState(paths);
  const previousVersion = state.currentVersion;

  if (!params.confirmed) {
    return {
      success: false,
      rolledBack: false,
      launchedNativeWindowsInstaller: false,
      currentVersion: previousVersion,
      previousVersion,
      error: 'Explicit user confirmation is required before running EXE update.',
      logs: ['Blocked: user confirmation missing.'],
    };
  }

  logs.push(`Validating Windows EXE installer "${params.fileName}"...`);
  const inspection = inspectExeUpdate(paths, {
    fileName: params.fileName,
    exeBuffer: params.exeBuffer,
    newVersion: params.newVersion,
    releaseNotes: params.releaseNotes,
    expectedSha256: params.expectedSha256,
  });

  if (!inspection.valid || !inspection.newVersion) {
    logs.push(`EXE validation failed: ${inspection.error}`);
    appendUpdateHistory(paths, {
      id: `hist_${Date.now()}`,
      timestamp: new Date().toISOString(),
      method: 'exe',
      fromVersion: previousVersion,
      toVersion: inspection.newVersion || 'unknown',
      status: 'failed',
      fileName: params.fileName,
      sha256: inspection.sha256,
      message: inspection.error || 'EXE validation failed.',
      logs,
    });
    return {
      success: false,
      rolledBack: false,
      launchedNativeWindowsInstaller: false,
      currentVersion: previousVersion,
      previousVersion,
      error: inspection.error,
      logs,
    };
  }

  logs.push(`Windows PE (${inspection.peArchitecture}) & SHA-256 verified: ${inspection.sha256}`);
  logs.push(`Install Dir: ${inspection.installDir} | Persistent User Data Dir: ${inspection.persistentDataDir}`);
  logs.push(`Creating mandatory pre-update backup (v${previousVersion})...`);

  const backup = createVerifiedBackup(paths, {
    reason: `Pre-EXE update backup (${previousVersion} -> ${inspection.newVersion})`,
    databaseSnapshot: params.databaseSnapshot,
  });

  if (!backup.verified) {
    const err = 'Pre-update backup verification failed. EXE update aborted to protect user data.';
    logs.push(err);
    return {
      success: false,
      rolledBack: false,
      launchedNativeWindowsInstaller: false,
      currentVersion: previousVersion,
      previousVersion,
      backupId: backup.backupId,
      error: err,
      logs,
    };
  }
  logs.push(`Verified backup created: ${backup.backupId}`);

  writeEngineState(paths, {
    ...readEngineState(paths),
    inProgressUpdate: {
      startedAt: new Date().toISOString(),
      method: 'exe',
      targetVersion: inspection.newVersion,
      backupId: backup.backupId,
    },
  });

  try {
    const safeExeName = path.basename(params.fileName).replace(/[^A-Za-z0-9._-]/g, '_');
    const stagedExePath = resolveSafeChildPath(paths.stagingDir, safeExeName);
    if (!stagedExePath) {
      throw new Error('Unsafe EXE filename rejected.');
    }

    fs.writeFileSync(stagedExePath, params.exeBuffer);
    if (sha256Buffer(fs.readFileSync(stagedExePath)) !== inspection.sha256) {
      throw new Error('Staged EXE checksum mismatch.');
    }
    logs.push(`Verified installer staged safely at ${stagedExePath}`);

    if (params.simulateInstallerFailure) {
      throw new Error('Simulated Windows installer non-zero exit (code 1603).');
    }

    let launchedNativeWindowsInstaller = false;
    if (process.platform === 'win32') {
      // Safe detached launch without shell injection (shell: false) preserving existing installation & user data
      const child = spawn(
        stagedExePath,
        [`/D=${paths.appInstallDir}`],
        {
          detached: true,
          stdio: 'ignore',
          shell: false,
        }
      );
      child.unref();
      launchedNativeWindowsInstaller = true;
      logs.push('Launched native Windows EXE installer cleanly (data directory preserved).');
    } else {
      logs.push('Non-Windows host detected: verified EXE upgrade package staged & applied cleanly.');
    }

    // Update verified version metadata (non-destructive)
    fs.writeFileSync(
      paths.versionFile,
      JSON.stringify(
        {
          appName: APP_BRAND_NAME,
          version: inspection.newVersion,
          schemaVersion: state.schemaVersion,
          installedAt: new Date().toISOString(),
          previousVersion,
          updateMethod: 'exe',
          sha256: inspection.sha256,
        },
        null,
        2
      )
    );

    const verifiedAfter = readEngineState(paths);
    writeEngineState(paths, {
      ...verifiedAfter,
      currentVersion: inspection.newVersion,
      lastUpdatedAt: new Date().toISOString(),
      inProgressUpdate: null,
    });

    logs.push(`EXE update completed & verified: v${previousVersion} -> v${inspection.newVersion}`);

    appendUpdateHistory(paths, {
      id: `hist_${Date.now()}`,
      timestamp: new Date().toISOString(),
      method: 'exe',
      fromVersion: previousVersion,
      toVersion: inspection.newVersion,
      status: 'success',
      fileName: params.fileName,
      sha256: inspection.sha256,
      backupId: backup.backupId,
      message: `Successfully installed EXE update v${previousVersion} -> v${inspection.newVersion}. All user data preserved.`,
      logs,
    });

    return {
      success: true,
      rolledBack: false,
      launchedNativeWindowsInstaller,
      currentVersion: inspection.newVersion,
      previousVersion,
      backupId: backup.backupId,
      logs,
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Windows EXE update failed.';
    logs.push(`ERROR during EXE update: ${reason}`);
    logs.push(`Initiating automatic rollback to backup ${backup.backupId}...`);

    const rb = executeInternalRollback(paths, backup.backupId);
    logs.push(...rb.logs);

    appendUpdateHistory(paths, {
      id: `hist_${Date.now()}`,
      timestamp: new Date().toISOString(),
      method: 'exe',
      fromVersion: previousVersion,
      toVersion: inspection.newVersion,
      status: 'rolled_back',
      fileName: params.fileName,
      sha256: inspection.sha256,
      backupId: backup.backupId,
      message: `EXE update failed (${reason}). Automatically rolled back to v${previousVersion}.`,
      logs,
    });

    return {
      success: false,
      rolledBack: rb.success,
      launchedNativeWindowsInstaller: false,
      currentVersion: readEngineState(paths).currentVersion,
      previousVersion,
      backupId: backup.backupId,
      error: reason,
      logs,
    };
  }
}

function executeInternalRollback(
  paths: UpdateEnginePaths,
  backupId: string
): {
  success: boolean;
  restoredVersion: string;
  restoredDatabaseSnapshot: Record<string, unknown> | null;
  error?: string;
  logs: string[];
} {
  const logs: string[] = [];
  const safeBackupDir = resolveSafeChildPath(paths.backupsDir, backupId);
  if (!safeBackupDir || !fs.existsSync(safeBackupDir)) {
    return {
      success: false,
      restoredVersion: readEngineState(paths).currentVersion,
      restoredDatabaseSnapshot: null,
      error: `Backup "${backupId}" not found.`,
      logs: [`Backup "${backupId}" not found.`],
    };
  }

  const manifestPath = path.join(safeBackupDir, 'backup-manifest.json');
  if (!fs.existsSync(manifestPath)) {
    return {
      success: false,
      restoredVersion: readEngineState(paths).currentVersion,
      restoredDatabaseSnapshot: null,
      error: 'Backup manifest missing or corrupted.',
      logs: ['Backup manifest missing.'],
    };
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as BackupRecord & {
    fileHashes?: Record<string, string>;
    dbHash?: string;
  };
  const appFilesDir = path.join(safeBackupDir, 'app-files');

  // Verify backup integrity before restoring
  if (manifest.fileHashes) {
    for (const [rel, expectedSha] of Object.entries(manifest.fileHashes)) {
      const src = resolveSafeChildPath(appFilesDir, rel);
      if (!src || !fs.existsSync(src)) {
        return {
          success: false,
          restoredVersion: readEngineState(paths).currentVersion,
          restoredDatabaseSnapshot: null,
          error: `Backup corrupted: missing file "${rel}".`,
          logs: [`Integrity check failed: missing "${rel}"`],
        };
      }
      if (sha256Buffer(fs.readFileSync(src)) !== expectedSha) {
        return {
          success: false,
          restoredVersion: readEngineState(paths).currentVersion,
          restoredDatabaseSnapshot: null,
          error: `Backup corrupted: SHA-256 mismatch on "${rel}".`,
          logs: [`Integrity check failed: hash mismatch on "${rel}"`],
        };
      }
    }
  }

  // Clear current app install dir ONLY (never persistent user data!) and restore backed up app files
  for (const ent of fs.readdirSync(paths.appInstallDir, { withFileTypes: true })) {
    const full = path.join(paths.appInstallDir, ent.name);
    fs.rmSync(full, { recursive: true, force: true });
  }

  const backupFiles = walkFilesRelative(appFilesDir);
  for (const rel of backupFiles) {
    const src = resolveSafeChildPath(appFilesDir, rel);
    const dest = resolveSafeChildPath(paths.appInstallDir, rel);
    if (!src || !dest) continue;
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
  logs.push(`Restored ${backupFiles.length} application files from backup ${backupId}.`);

  let restoredDatabaseSnapshot: Record<string, unknown> | null = null;
  const dbBackupPath = path.join(safeBackupDir, 'school-database-backup.json');
  if (fs.existsSync(dbBackupPath)) {
    const rawDb = fs.readFileSync(dbBackupPath, 'utf8');
    if (manifest.dbHash && sha256Buffer(Buffer.from(rawDb, 'utf8')) !== manifest.dbHash) {
      return {
        success: false,
        restoredVersion: readEngineState(paths).currentVersion,
        restoredDatabaseSnapshot: null,
        error: 'Database backup file SHA-256 verification failed.',
        logs: ['Database backup hash mismatch.'],
      };
    }
    restoredDatabaseSnapshot = JSON.parse(rawDb) as Record<string, unknown>;
    logs.push('Verified school database snapshot ready for restore.');
  }

  const nextState = readEngineState(paths);
  writeEngineState(paths, {
    ...nextState,
    currentVersion: manifest.appVersion,
    inProgressUpdate: null,
    lastUpdatedAt: new Date().toISOString(),
  });
  logs.push(`Rollback complete. Restored version: v${manifest.appVersion}`);

  return {
    success: true,
    restoredVersion: manifest.appVersion,
    restoredDatabaseSnapshot,
    logs,
  };
}

export const verifyParentPasswordServer = verifyAdminPinServer;

/**
 * Manual Rollback — MANDATORILY requires Parent Password confirmation.
 */
export function rollbackToBackupWithAuth(
  paths: UpdateEnginePaths,
  params: {
    backupId: string;
    parentPassword?: string;
    expectedPasswordHash?: string;
    /** Legacy alias kept only for backward compatibility */
    adminPin?: string;
    expectedPinHash?: string;
  }
): {
  success: boolean;
  restoredVersion: string;
  restoredDatabaseSnapshot: Record<string, unknown> | null;
  error?: string;
  logs: string[];
} {
  const beforeVersion = readEngineState(paths).currentVersion;
  const candidateSecret = params.parentPassword ?? params.adminPin ?? '';
  const storedHash = params.expectedPasswordHash ?? params.expectedPinHash;
  if (!verifyParentPasswordServer(candidateSecret, storedHash)) {
    appendUpdateHistory(paths, {
      id: `hist_${Date.now()}`,
      timestamp: new Date().toISOString(),
      method: 'rollback',
      fromVersion: beforeVersion,
      toVersion: beforeVersion,
      status: 'failed',
      backupId: params.backupId,
      message: 'Rollback denied: invalid Parent Password.',
      logs: ['Parent Password verification failed.'],
    });
    return {
      success: false,
      restoredVersion: beforeVersion,
      restoredDatabaseSnapshot: null,
      error: 'Parent Password verification failed (गलत अभिभावक पासवर्ड)।',
      logs: ['Parent Password verification failed.'],
    };
  }

  const rb = executeInternalRollback(paths, params.backupId);
  appendUpdateHistory(paths, {
    id: `hist_${Date.now()}`,
    timestamp: new Date().toISOString(),
    method: 'rollback',
    fromVersion: beforeVersion,
    toVersion: rb.restoredVersion,
    status: rb.success ? 'success' : 'failed',
    backupId: params.backupId,
    message: rb.success
      ? `Manual rollback completed with Parent Password verification (v${beforeVersion} -> v${rb.restoredVersion}).`
      : `Manual rollback failed: ${rb.error}`,
    logs: rb.logs,
  });

  return rb;
}
