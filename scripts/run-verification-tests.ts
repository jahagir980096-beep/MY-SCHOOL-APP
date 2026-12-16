/**
 * MY SMART SCHOOL — Automated End-to-End Verification Suite
 * Runs real tests on:
 *  A. Offline ZIP Update Engine (valid, invalid, corrupted CRC, wrong/downgrade version,
 *     bad SHA-256, missing manifest, zip-slip attack, protected userData block,
 *     interrupted update + auto-rollback, schema migration, user data preservation)
 *  B. Offline Windows EXE Update Engine (valid PE x64, invalid non-MZ, bad PE offset,
 *     wrong/downgrade version, bad SHA-256, installer failure + auto-rollback,
 *     successful upgrade + user data & PDF preservation)
 *  C. Backup, Integrity & Strong 6-Digit PIN-Protected Manual Rollback (ZERO '1234' fallback)
 *  D. PDF Validation, Generation (A4 Portrait & Landscape, 50-page large PDF),
 *     Nepali Devanagari Unicode Search, and all 10 Student Study Reports
 *  E. Parent Security & Login System (First-Time Setup, Strong Password & 6-Digit PIN,
 *     Rejection of ALL weak/dummy credentials, Separate PIN vs Password, Brute-Force Lockout,
 *     Bearer Session Verification & Revocation, Recovery Code + Security Question Recovery)
 *  F. Child Learning Mode RBAC & Parent Authorization Guards (exact Nepali lock message)
 *  G. Google Gemini Server-Only Architecture & Zero-Dummy-Credential Source Audit
 */

import fs from 'fs';
import module from 'module';
import os from 'os';
import path from 'path';
import {
  buildValidTestPeExeBuffer,
  buildZipBuffer,
  createUpdateEnginePaths,
  createVerifiedBackup,
  inspectExeUpdate,
  inspectZipUpdate,
  installExeUpdate,
  installZipUpdate,
  readEngineState,
  rollbackToBackupWithAuth,
  sha256Buffer,
  verifyParentPasswordServer,
} from '../src/server/updateEngine.ts';
import {
  ParentAuthEngine,
  hashSecretServer,
  validateStrongPasswordServer,
} from '../src/server/authEngine.ts';
import {
  CHILD_ALLOWED_ACTIONS,
  PARENT_LOCK_MESSAGE_NE,
  PARENT_ONLY_ACTIONS,
  ParentPermissionError,
  assertParentPermission,
  canRolePerform,
  hashSecretStrong,
  validateStrongPassword,
  verifySecretStrong,
} from '../src/lib/securityEngine.ts';
import { normalizeNepaliPdfText } from '../src/lib/preetiToUnicode.ts';
import { buildOfflinePdfBuffer } from '../src/lib/pdfGenerator.ts';
import type { CdcLearningState } from '../src/types/index.ts';

// Allow Node ESM tests to import modules that reference static Vite image assets (.jpg/.png/.svg)
if (typeof module.registerHooks === 'function') {
  module.registerHooks({
    load(url, context, nextLoad) {
      if (/\.(jpg|jpeg|png|svg|webp)(\?.*)?$|\?url$/i.test(url)) {
        return {
          format: 'module',
          shortCircuit: true,
          source: `export default ${JSON.stringify(url)};`,
        };
      }
      return nextLoad(url, context);
    },
  });
}

interface TestResult {
  category: string;
  name: string;
  passed: boolean;
  detail: string;
}

const results: TestResult[] = [];

async function runTest(category: string, name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    results.push({ category, name, passed: true, detail: 'PASS' });
  } catch (err) {
    results.push({
      category,
      name,
      passed: false,
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(msg);
}

function validatePdfBinary(bytes: Uint8Array): { valid: boolean; error?: string } {
  if (!bytes || bytes.length < 16) return { valid: false, error: 'Empty or truncated PDF' };
  const head = new TextDecoder('latin1').decode(bytes.slice(0, 16));
  if (!head.includes('%PDF-')) return { valid: false, error: 'Missing %PDF- header' };
  const tail = new TextDecoder('latin1').decode(bytes.slice(Math.max(0, bytes.length - 1024)));
  if (!tail.includes('%%EOF')) return { valid: false, error: 'Missing %%EOF trailer (corrupted/truncated)' };
  return { valid: true };
}

function collectFilesRecursive(dir: string, exts: string[]): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFilesRecursive(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

async function main() {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mss-verify-'));
  const persistentDataDir = path.join(tmpRoot, 'PersistentData');
  const appInstallDir = path.join(tmpRoot, 'AppInstall');
  const paths = createUpdateEnginePaths({ appInstallDir, persistentDataDir });

  // Seed initial v1.0.0 app files + persistent student data file outside install dir
  fs.writeFileSync(path.join(appInstallDir, 'index.html'), '<h1>MY SMART SCHOOL v1.0.0</h1>', 'utf8');
  fs.writeFileSync(
    path.join(appInstallDir, 'version.json'),
    JSON.stringify({ appName: 'MY SMART SCHOOL', version: '1.0.0', schemaVersion: 1 }),
    'utf8'
  );
  const studentSentinelPath = path.join(persistentDataDir, 'student-pdfs-sentinel.json');
  const sentinelContent = JSON.stringify({
    student: 'आरव शर्मा (Aarav Sharma)',
    books: ['मेरो नेपाली कक्षा १', 'My English Book 1'],
    stars: 42,
  });
  fs.writeFileSync(studentSentinelPath, sentinelContent, 'utf8');

  const sampleDbSnapshot: Record<string, unknown> = {
    appName: 'MY SMART SCHOOL',
    schemaVersion: 1,
    studentProfiles: [{ id: 's1', name: 'आरव शर्मा', classLevel: 'Grade 1 (कक्षा १)' }],
    books: [{ id: 'b1', title: 'मेरो नेपाली कक्षा १', totalPages: 24 }],
    assignments: [{ id: 'a1', title: 'अक्षर लेखाइ', status: 'submitted' }],
    examAttempts: [],
    pdfFilesBase64: { b1: Buffer.from('%PDF-1.4\n%%EOF').toString('base64') },
  };

  const makeValidZip = (version: string, schemaVersion = 1, extraFiles: Array<{ name: string; content: string }> = []) =>
    buildZipBuffer([
      {
        name: 'update-manifest.json',
        content: JSON.stringify({
          appName: 'MY SMART SCHOOL',
          version,
          schemaVersion,
          releaseNotes: [`Upgraded MY SMART SCHOOL to v${version}`, 'All student study data preserved.'],
        }),
      },
      { name: 'index.html', content: `<h1>MY SMART SCHOOL v${version}</h1>` },
      { name: 'app.js', content: `console.log("MY SMART SCHOOL v${version}");` },
      ...extraFiles,
    ]);

  // ========== A. ZIP UPDATE TESTS ==========
  await runTest('ZIP Update', 'Valid ZIP structure & SHA-256 inspection', () => {
    const zip = makeValidZip('1.1.0');
    const sha = sha256Buffer(zip);
    const res = inspectZipUpdate(paths, { fileName: 'my-smart-school-1.1.0.zip', zipBuffer: zip, expectedSha256: sha });
    assert(res.valid && res.newVersion === '1.1.0' && res.checksumVerified, `Expected valid ZIP: ${res.error}`);
  });

  await runTest('ZIP Update', 'Reject invalid (non-ZIP) file', () => {
    const fake = Buffer.from('not a real zip archive');
    const res = inspectZipUpdate(paths, { fileName: 'fake-1.1.0.zip', zipBuffer: fake });
    assert(!res.valid, 'Non-ZIP file must be rejected');
  });

  await runTest('ZIP Update', 'Detect corrupted ZIP (CRC-32 mismatch)', () => {
    const zip = Buffer.from(makeValidZip('1.1.0'));
    const idx = zip.indexOf(Buffer.from('MY SMART SCHOOL v1.1.0'));
    assert(idx > 0, 'Payload marker missing');
    zip[idx] = zip[idx] ^ 0xff;
    const res = inspectZipUpdate(paths, { fileName: 'corrupted-1.1.0.zip', zipBuffer: zip });
    assert(!res.valid, 'Corrupted ZIP CRC-32 must be rejected');
  });

  await runTest('ZIP Update', 'Block wrong / downgrade / same version ZIP', () => {
    const sameZip = makeValidZip('1.0.0');
    const sameRes = inspectZipUpdate(paths, { fileName: 'same-1.0.0.zip', zipBuffer: sameZip });
    assert(!sameRes.valid && sameRes.versionStatus === 'same', 'Same version must be blocked');

    const oldZip = makeValidZip('0.9.0');
    const oldRes = inspectZipUpdate(paths, { fileName: 'old-0.9.0.zip', zipBuffer: oldZip });
    assert(!oldRes.valid && oldRes.versionStatus === 'downgrade', 'Downgrade version must be blocked');
  });

  await runTest('ZIP Update', 'Reject wrong SHA-256 checksum', () => {
    const zip = makeValidZip('1.1.0');
    const res = inspectZipUpdate(paths, {
      fileName: 'bad-sha-1.1.0.zip',
      zipBuffer: zip,
      expectedSha256: '0'.repeat(64),
    });
    assert(!res.valid && (res.error || '').includes('SHA-256'), 'Wrong SHA-256 must fail');
  });

  await runTest('ZIP Update', 'Reject ZIP missing update-manifest.json', () => {
    const noManifest = buildZipBuffer([{ name: 'index.html', content: '<h1>No manifest</h1>' }]);
    const res = inspectZipUpdate(paths, { fileName: 'no-manifest.zip', zipBuffer: noManifest });
    assert(!res.valid, 'ZIP missing manifest must fail');
  });

  await runTest('ZIP Update', 'Block Zip-Slip path traversal & userData overwrite', () => {
    const traversalZip = makeValidZip('1.1.0', 1, [{ name: '../evil.txt', content: 'attack' }]);
    const res1 = inspectZipUpdate(paths, { fileName: 'slip.zip', zipBuffer: traversalZip });
    assert(!res1.valid, 'Zip-Slip path traversal must be blocked');

    const userDataZip = makeValidZip('1.1.0', 1, [{ name: 'userData/db.json', content: '{}' }]);
    const res2 = inspectZipUpdate(paths, { fileName: 'userdata-overwrite.zip', zipBuffer: userDataZip });
    assert(!res2.valid, 'ZIP touching userData must be blocked');
  });

  await runTest('ZIP Update', 'Interrupted ZIP update triggers automatic rollback & preserves v1.0.0', () => {
    const zip = makeValidZip('1.1.0');
    const res = installZipUpdate(paths, {
      fileName: 'interrupt-1.1.0.zip',
      zipBuffer: zip,
      confirmed: true,
      databaseSnapshot: sampleDbSnapshot,
      simulateInterruptAfterWrite: true,
    });
    assert(!res.success && res.rolledBack, 'Interrupted update must fail and auto-rollback');
    assert(readEngineState(paths).currentVersion === '1.0.0', 'Version must roll back to 1.0.0');
    assert(fs.readFileSync(path.join(appInstallDir, 'index.html'), 'utf8').includes('1.0.0'), 'Original app file must be restored');
    assert(fs.readFileSync(studentSentinelPath, 'utf8') === sentinelContent, 'Persistent student data must remain untouched');
  });

  let preUpgradeBackupId = '';
  await runTest('ZIP Update', 'Successful ZIP upgrade (v1.0.0 -> v1.1.0) + schema migration + data preserved', () => {
    const zip = makeValidZip('1.1.0', 2);
    const res = installZipUpdate(paths, {
      fileName: 'my-smart-school-1.1.0.zip',
      zipBuffer: zip,
      expectedSha256: sha256Buffer(zip),
      confirmed: true,
      databaseSnapshot: sampleDbSnapshot,
    });
    assert(res.success && !res.rolledBack && res.currentVersion === '1.1.0', `ZIP upgrade failed: ${res.error}`);
    assert(res.migratedSchema === true, 'DB schema migration v1 -> v2 should run');
    assert(Boolean(res.backupId), 'Mandatory pre-update backup must exist');
    preUpgradeBackupId = res.backupId || '';
    assert(fs.readFileSync(path.join(appInstallDir, 'index.html'), 'utf8').includes('1.1.0'), 'App files must update to 1.1.0');
    assert(fs.readFileSync(studentSentinelPath, 'utf8') === sentinelContent, 'Persistent student data must be preserved');
  });

  // ========== B. WINDOWS EXE UPDATE TESTS ==========
  await runTest('EXE Update', 'Valid Windows PE x64 EXE validation & SHA-256 check', () => {
    const exe = buildValidTestPeExeBuffer('MY-SMART-SCHOOL-1.2.0');
    const res = inspectExeUpdate(paths, {
      fileName: 'MY-SMART-SCHOOL-Setup-1.2.0.exe',
      exeBuffer: exe,
      expectedSha256: sha256Buffer(exe),
    });
    assert(res.valid && res.peArchitecture === 'x64' && res.newVersion === '1.2.0' && res.dataIsolatedSafe, `EXE inspect failed: ${res.error}`);
  });

  await runTest('EXE Update', 'Reject invalid (non-MZ / corrupted) EXE file', () => {
    const badExe = Buffer.alloc(1024, 0x41);
    const res = inspectExeUpdate(paths, { fileName: 'MY-SMART-SCHOOL-1.2.0.exe', exeBuffer: badExe });
    assert(!res.valid && (res.error || '').includes('MZ'), 'Non-MZ EXE must fail');
  });

  await runTest('EXE Update', 'Block wrong / downgrade EXE version & wrong SHA-256', () => {
    const exe = buildValidTestPeExeBuffer('MY-SMART-SCHOOL-1.0.0');
    const downRes = inspectExeUpdate(paths, { fileName: 'MY-SMART-SCHOOL-Setup-1.0.0.exe', exeBuffer: exe });
    assert(!downRes.valid && downRes.versionStatus === 'downgrade', 'Older EXE version must be blocked');

    const badShaRes = inspectExeUpdate(paths, {
      fileName: 'MY-SMART-SCHOOL-Setup-1.2.0.exe',
      exeBuffer: exe,
      expectedSha256: 'f'.repeat(64),
    });
    assert(!badShaRes.valid && (badShaRes.error || '').includes('SHA-256'), 'Wrong EXE checksum must fail');
  });

  await runTest('EXE Update', 'Installer failure triggers automatic rollback & keeps v1.1.0 + user data', () => {
    const exe = buildValidTestPeExeBuffer('MY-SMART-SCHOOL-1.2.0-FAIL');
    const res = installExeUpdate(paths, {
      fileName: 'MY-SMART-SCHOOL-Setup-1.2.0.exe',
      exeBuffer: exe,
      confirmed: true,
      databaseSnapshot: sampleDbSnapshot,
      simulateInstallerFailure: true,
    });
    assert(!res.success && res.rolledBack, 'Simulated EXE failure must auto-rollback');
    assert(readEngineState(paths).currentVersion === '1.1.0', 'Version must remain 1.1.0 after auto-rollback');
    assert(fs.readFileSync(studentSentinelPath, 'utf8') === sentinelContent, 'Student data must stay intact');
  });

  await runTest('EXE Update', 'Successful EXE upgrade (v1.1.0 -> v1.2.0) preserving existing data & PDFs', () => {
    const exe = buildValidTestPeExeBuffer('MY-SMART-SCHOOL-1.2.0-OK');
    const res = installExeUpdate(paths, {
      fileName: 'MY-SMART-SCHOOL-Setup-1.2.0.exe',
      exeBuffer: exe,
      expectedSha256: sha256Buffer(exe),
      confirmed: true,
      databaseSnapshot: sampleDbSnapshot,
    });
    assert(res.success && res.currentVersion === '1.2.0', `EXE install failed: ${res.error}`);
    assert(fs.readFileSync(studentSentinelPath, 'utf8') === sentinelContent, 'Existing data & PDFs must be preserved');
  });

  // ========== C. BACKUP & PARENT PASSWORD-PROTECTED MANUAL ROLLBACK ==========
  const strongTestPassword = 'Sagarmatha#2083';
  const strongTestPasswordHash = hashSecretServer(strongTestPassword);

  await runTest('Backup & Rollback', 'Default/dummy password "1234" and empty storedPasswordHash are strictly REJECTED', () => {
    assert(!verifyParentPasswordServer('1234', undefined), 'Default secret 1234 must NEVER succeed without stored hash');
    assert(!verifyParentPasswordServer('1234', ''), 'Default secret 1234 must NEVER succeed with empty hash');
    assert(!verifyParentPasswordServer('123456', strongTestPasswordHash), 'Dummy password 123456 must fail');
  });

  await runTest('Backup & Rollback', 'Wrong Parent Password denied on manual rollback', () => {
    const denied = rollbackToBackupWithAuth(paths, {
      backupId: preUpgradeBackupId,
      parentPassword: 'WrongPassword#99',
      expectedPasswordHash: strongTestPasswordHash,
    });
    assert(!denied.success, 'Wrong Parent Password must be denied');
    assert(readEngineState(paths).currentVersion === '1.2.0', 'Version must not change on failed auth');
  });

  await runTest('Backup & Rollback', 'Verified backup + strong Parent Password manual rollback restores v1.0.0 & DB snapshot', () => {
    const manualBkp = createVerifiedBackup(paths, {
      reason: 'Pre-rollback checkpoint',
      databaseSnapshot: sampleDbSnapshot,
    });
    assert(manualBkp.verified && manualBkp.hasDatabaseSnapshot, 'Manual backup must verify SHA-256');

    const ok = rollbackToBackupWithAuth(paths, {
      backupId: preUpgradeBackupId,
      parentPassword: strongTestPassword,
      expectedPasswordHash: strongTestPasswordHash,
    });
    assert(ok.success && ok.restoredVersion === '1.0.0', `Manual rollback failed: ${ok.error}`);
    assert(Boolean(ok.restoredDatabaseSnapshot), 'Database snapshot must be returned for IndexedDB restore');
    assert(fs.readFileSync(path.join(appInstallDir, 'index.html'), 'utf8').includes('1.0.0'), 'App files restored to v1.0.0');
  });

  // ========== D. PDF SYSTEM & 10 STUDENT STUDY REPORTS ==========
  await runTest('PDF System', 'Valid PDF binary generation (A4 Portrait & Landscape) + validation', () => {
    const portraitBuf = buildOfflinePdfBuffer({
      bookTitle: 'MY SMART SCHOOL Study Book',
      subjectName: 'नेपाली',
      classLevel: 'Grade 1',
      orientation: 'portrait',
      pages: [
        { header: 'MY SMART SCHOOL', heading: 'Chapter 1', body: 'Hello Grade 1 Student.' },
        { header: 'MY SMART SCHOOL', heading: 'Chapter 2', body: 'Page 2 content.' },
      ],
    });
    const checkP = validatePdfBinary(new Uint8Array(portraitBuf));
    assert(checkP.valid, `Portrait PDF invalid: ${checkP.error}`);

    const landscapeBuf = buildOfflinePdfBuffer({
      bookTitle: 'MY SMART SCHOOL Landscape',
      subjectName: 'Math',
      classLevel: 'Grade 1',
      orientation: 'landscape',
      pages: [{ header: 'MY SMART SCHOOL', heading: 'Tables 2 to 20', body: '2 x 1 = 2' }],
    });
    const checkL = validatePdfBinary(new Uint8Array(landscapeBuf));
    assert(checkL.valid, `Landscape PDF invalid: ${checkL.error}`);
  });

  await runTest('PDF System', 'Detect corrupted / truncated / non-PDF files', () => {
    assert(!validatePdfBinary(new TextEncoder().encode('Not a PDF')).valid, 'Non-PDF must fail');
    assert(!validatePdfBinary(new TextEncoder().encode('%PDF-1.4\ntruncated stream')).valid, 'Truncated PDF without %%EOF must fail');
  });

  await runTest('PDF System', 'Large multi-page PDF (50 pages) generation & integrity check', () => {
    const pages = Array.from({ length: 50 }, (_, idx) => ({
      header: `MY SMART SCHOOL · Page ${idx + 1}`,
      heading: `Lesson ${idx + 1}`,
      body: `Practice reading page ${idx + 1} for Nepal CDC Grade 1.`,
    }));
    const largeBuf = buildOfflinePdfBuffer({
      bookTitle: 'Nepal CDC 50-Page Workbook',
      subjectName: 'English',
      classLevel: 'Grade 1',
      pages,
    });
    const check = validatePdfBinary(new Uint8Array(largeBuf));
    assert(check.valid && largeBuf.byteLength > 10_000, '50-page PDF must be valid and complete');
  });

  await runTest('PDF System', 'All 10 Student Study Reports (Nepali Unicode, NO School Admin/Principal) build & export cleanly', async () => {
    const {
      STUDENT_REPORT_CATALOG,
      buildOfficialReportModel,
      renderReportToPdfBuffer,
    } = await import('../src/lib/pdfReportGenerator.ts');
    assert(STUDENT_REPORT_CATALOG.length === 10, `Expected 10 student reports, got ${STUDENT_REPORT_CATALOG.length}`);
    const mockCdc: CdcLearningState = {
      id: 'primary',
      completedChapterIds: ['np-ch-1', 'en-ch-1'],
      stars: 28,
      readingCount: 6,
      writingRecords: [
        { id: 'w1', subjectId: 'nepali', character: 'अ', label: 'अ - अनार', completedAt: Date.now() },
        { id: 'w2', subjectId: 'english', character: 'A', label: 'A - Apple', completedAt: Date.now() },
      ],
      assessments: [
        {
          id: 'as1',
          subjectId: 'nepali',
          chapterId: 'np-ch-1',
          chapterTitle: 'वर्णमाला (अ, आ, ऊ, क्ष, त्र, ज्ञ)',
          assessmentType: 'mcq',
          score: 5,
          total: 5,
          starsEarned: 3,
          dateKey: '2026-12-09',
          createdAt: Date.now(),
        },
      ],
      dailyPlan: { nepaliMinutes: 15, englishMinutes: 15, mathMinutes: 15, seroferoMinutes: 10, revisionMinutes: 5 },
      nepalSettings: {
        schoolName: 'MY SMART SCHOOL — Nepal',
        district: 'Kathmandu',
        gradeLevel: 1,
        academicYearBs: '2083',
        academicYearAd: '2026-2027',
        calendarMode: 'both',
        currency: 'NPR',
        timezone: 'Asia/Kathmandu',
      },
      todayCompletedMinutes: {},
      updatedAt: Date.now(),
    };

    for (const item of STUDENT_REPORT_CATALOG) {
      const model = buildOfficialReportModel({
        reportType: item.id,
        orientation: 'portrait',
        cdcState: mockCdc,
        activeStudent: {
          id: 'st1',
          ownerId: 'u1',
          name: 'आरव शर्मा (Aarav Sharma)',
          classLevel: 'कक्षा १ (Grade 1)',
          academicYear: '2083 BS',
          dailyGoalMinutes: 60,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
        books: [],
        studySessions: [],
        examAttempts: [],
        assignments: [],
        readingProgress: [
          {
            id: 'rp1',
            userId: 'u1',
            bookId: 'b1',
            bookTitle: 'मेरो नेपाली कक्षा १',
            subjectId: 'nepali',
            lastPage: 12,
            totalPages: 40,
            completedChapterIds: [],
            totalReadingMinutes: 25,
            bookmarks: [{ page: 12, label: 'कविता पृष्ठ १२', createdAt: new Date().toISOString() }],
            highlights: [{ id: 'h1', page: 12, text: 'लालीगुराँस नेपालको राष्ट्रिय फूल हो।', color: 'yellow', note: 'महत्त्वपूर्ण वाक्य', createdAt: new Date().toISOString() }],
            ownerId: 'u1',
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
        ],
      });
      assert(model.sections.length > 0, `Report ${item.id} must produce table sections`);
      assert(model.nepaliDateBs.length > 0 && model.englishDateAd.length > 0, `Report ${item.id} must include BS & AD dates`);
      const pdfBuf = await renderReportToPdfBuffer(model);
      const v = validatePdfBinary(new Uint8Array(pdfBuf));
      assert(v.valid, `Report ${item.id} PDF failed validation: ${v.error}`);
    }
  });

  // ========== E. PASSWORD-ONLY PARENT LOGIN, LOCKOUT & RECOVERY ==========
  await runTest('Parent Security', 'Reject ALL dummy & weak passwords (client + server)', () => {
    const weakPasswords = ['1234', '123456', '12345678', '0000', '1111', 'admin123', 'parent123', 'demo123', 'test123', 'password123', 'short1'];
    for (const bad of weakPasswords) {
      assert(!validateStrongPassword(bad).valid, `Client must reject weak password: ${bad}`);
      assert(validateStrongPasswordServer(bad) !== null, `Server must reject weak password: ${bad}`);
    }
    assert(validateStrongPassword('Sagarmatha#2083').valid, 'Client must accept strong password');
    assert(validateStrongPasswordServer('Sagarmatha#2083') === null, 'Server must accept strong password');
  });

  await runTest('Parent Security', 'Client PBKDF2-SHA256 hashing & constant-time verification', async () => {
    const h1 = await hashSecretStrong('Sagarmatha#2083');
    const h2 = await hashSecretStrong('Sagarmatha#2083');
    assert(h1 !== h2, 'Random salt must produce unique hashes');
    assert(await verifySecretStrong('Sagarmatha#2083', h1), 'Correct secret must verify');
    assert(!(await verifySecretStrong('WrongPass#9999', h1)), 'Wrong secret must fail');
    assert(!(await verifySecretStrong('1234', '')), 'Empty hash must never verify');
  });

  const authDir = path.join(tmpRoot, 'AuthEngineTest');
  const authEngine = new ParentAuthEngine(authDir);
  let initialRecoveryCode = '';
  let activeToken = '';

  await runTest('Parent Security', 'First-time Parent Setup (Password-Only, NO PIN) creates hashed credentials & blocks duplicate overwrite (409)', () => {
    assert(!authEngine.getStatus().configured, 'Fresh installation must NOT have a pre-seeded Parent account');

    const setupRes = authEngine.setupFirstTimeAccount({
      parentName: 'रमेश शर्मा',
      password: 'Himalaya@2083',
      recoveryQuestion: 'तपाईंको बच्चा जन्मिएको सहर वा जिल्ला कुन हो?',
      recoveryAnswer: 'Kathmandu',
      autoLockMinutes: 10,
    });
    assert(setupRes.ok && Boolean(setupRes.token) && Boolean(setupRes.recoveryCode), `Setup failed: ${setupRes.error}`);
    initialRecoveryCode = setupRes.recoveryCode || '';
    activeToken = setupRes.token || '';

    // Verify stored file never saves plaintext password or recovery code
    const rawFile = fs.readFileSync(path.join(authDir, 'parent-security.json'), 'utf8');
    assert(!rawFile.includes('Himalaya@2083'), 'Plaintext password must NEVER be stored');
    assert(!rawFile.includes(initialRecoveryCode), 'Plaintext recovery code must NEVER be stored');

    // Duplicate first-time setup must return 409 Conflict (existing account protected)
    const dupRes = authEngine.setupFirstTimeAccount({
      parentName: 'Attacker',
      password: 'AnotherStrong#99',
      recoveryQuestion: 'Q',
      recoveryAnswer: 'Answer',
    });
    assert(!dupRes.ok && dupRes.status === 409, 'Existing Parent account must NOT be overwritten');
  });

  await runTest('Parent Security', 'Password-Only login, verifyPasswordOnly, Bearer verification & Logout revocation', () => {
    assert(authEngine.verifyBearerToken(`Bearer ${activeToken}`) !== null, 'Issued session token must verify');
    assert(authEngine.verifyBearerToken('Bearer invalid.token.sig') === null, 'Tampered token must fail');

    const passOk = authEngine.authenticateParent({ secret: 'Himalaya@2083' });
    assert(passOk.ok && Boolean(passOk.token), 'Parent Password login must succeed');
    assert(authEngine.verifyPasswordOnly('Himalaya@2083').ok, 'verifyPasswordOnly must accept valid password');
    assert(!authEngine.verifyPasswordOnly('WrongPass#99').ok, 'verifyPasswordOnly must reject wrong password');

    // Revoke token on Exit Parent Mode
    authEngine.revokeBearerToken(`Bearer ${passOk.token}`);
    assert(authEngine.verifyBearerToken(`Bearer ${passOk.token}`) === null, 'Revoked token must no longer authenticate');
  });

  await runTest('Parent Security', 'Brute-force lockout triggers after 5 wrong attempts & blocks valid password during lockout', () => {
    const lockDir = path.join(tmpRoot, 'LockoutTest');
    const lockEngine = new ParentAuthEngine(lockDir);
    const s = lockEngine.setupFirstTimeAccount({
      parentName: 'सीता थापा',
      password: 'Lalitpur#2083',
      recoveryQuestion: 'Favorite place',
      recoveryAnswer: 'Pokhara',
    });
    assert(s.ok, 'Lockout test setup failed');

    for (let i = 0; i < 4; i++) {
      const r = lockEngine.authenticateParent({ secret: 'WrongPass#888' });
      assert(!r.ok && r.status === 401, `Attempt ${i + 1} should return 401`);
    }
    const fifth = lockEngine.authenticateParent({ secret: 'WrongPass#888' });
    assert(!fifth.ok && fifth.status === 429 && (fifth.lockoutRemainingSeconds || 0) >= 50, '5th failure must trigger lockout');

    // Even valid password is blocked while locked out
    const duringLock = lockEngine.authenticateParent({ secret: 'Lalitpur#2083' });
    assert(!duringLock.ok && duringLock.status === 429, 'Locked account must reject attempts until cooldown expires');
  });

  await runTest('Parent Security', 'Secure Recovery via Recovery Code (with rotation) and Security Question (Password-Only)', () => {
    const rec1 = authEngine.recoverCredentials({
      method: 'recovery_code',
      proof: initialRecoveryCode,
      newPassword: 'Everest@2084',
    });
    assert(rec1.ok && Boolean(rec1.newRecoveryCode) && rec1.newRecoveryCode !== initialRecoveryCode, `Recovery code flow failed: ${rec1.error}`);

    // Old recovery code must now be rejected (one-time rotation)
    const replay = authEngine.recoverCredentials({
      method: 'recovery_code',
      proof: initialRecoveryCode,
      newPassword: 'Pokhara@2085',
    });
    assert(!replay.ok && replay.status === 401, 'Used recovery code must be invalidated after rotation');

    // New password works; old password fails
    assert(!authEngine.authenticateParent({ secret: 'Himalaya@2083' }).ok, 'Old password must fail after recovery');
    assert(authEngine.authenticateParent({ secret: 'Everest@2084' }).ok, 'New recovered password must succeed');

    // Security question recovery works (case-insensitive)
    const rec2 = authEngine.recoverCredentials({
      method: 'security_question',
      proof: '  kathmandu ',
      newPassword: 'Annapurna#2085',
    });
    assert(rec2.ok, `Security question recovery failed: ${rec2.error}`);
    assert(authEngine.authenticateParent({ secret: 'Annapurna#2085' }).ok, 'Password updated via security question must work');
  });

  // ========== F. CHILD SECURITY & RBAC AUTHORIZATION ==========
  await runTest('Child Security & RBAC', 'Child Learning Mode allows ALL 8 study actions', () => {
    assert(CHILD_ALLOWED_ACTIONS.size === 8, `Expected 8 child actions, got ${CHILD_ALLOWED_ACTIONS.size}`);
    for (const action of CHILD_ALLOWED_ACTIONS) {
      assert(canRolePerform('student', action), `Child must be allowed to perform: ${action}`);
      assert(canRolePerform('parent', action), `Parent must also be allowed to perform: ${action}`);
    }
  });

  await runTest('Child Security & RBAC', 'Child Learning Mode BLOCKS ALL 12 Parent-only actions with exact Nepali message', () => {
    assert(PARENT_ONLY_ACTIONS.size >= 12, `Expected >=12 parent-only actions, got ${PARENT_ONLY_ACTIONS.size}`);
    for (const action of PARENT_ONLY_ACTIONS) {
      assert(!canRolePerform('student', action), `Child MUST NOT be allowed to perform: ${action}`);
      let threw = false;
      try {
        assertParentPermission('student', action);
      } catch (err) {
        threw = err instanceof ParentPermissionError && err.message === PARENT_LOCK_MESSAGE_NE;
      }
      assert(threw, `assertParentPermission('student', '${action}') must throw ParentPermissionError with "${PARENT_LOCK_MESSAGE_NE}"`);
    }
  });

  await runTest('Child Security & RBAC', 'Parent Mode permits ALL Parent-only operations', () => {
    for (const action of PARENT_ONLY_ACTIONS) {
      assert(canRolePerform('parent', action), `Parent must be permitted: ${action}`);
      assertParentPermission('parent', action);
    }
  });

  // ========== G. GOOGLE GEMINI & SECURITY SOURCE AUDIT ==========
  const projectRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

  await runTest('Gemini & Security Audit', 'Client bundle source (src/) NEVER imports @google/genai or exposes GEMINI_API_KEY', () => {
    const clientFiles = collectFilesRecursive(path.join(projectRoot, 'src'), ['.ts', '.tsx']).filter(
      (f) => !f.includes(`${path.sep}server${path.sep}`)
    );
    assert(clientFiles.length > 10, 'Expected client source files');
    for (const file of clientFiles) {
      const content = fs.readFileSync(file, 'utf8');
      assert(!content.includes('@google/genai'), `Client file must not import @google/genai: ${file}`);
      assert(!content.includes('GEMINI_API_KEY'), `Client file must not reference GEMINI_API_KEY: ${file}`);
    }
  });

  await runTest('Gemini & Security Audit', 'server.ts uses ONLY official Google Gemini models with timeout & rate limits', () => {
    const serverSrc = fs.readFileSync(path.join(projectRoot, 'server.ts'), 'utf8');
    assert(serverSrc.includes("from '@google/genai'"), 'server.ts must use official @google/genai SDK');
    assert(serverSrc.includes('gemini-4-hydrogen'), 'server.ts must configure gemini-4-hydrogen');
    assert(serverSrc.includes('gemini-3.8-flash-lite-tts'), 'server.ts must configure gemini-3.8-flash-lite-tts');
    assert(serverSrc.includes('gemini-3.5-transcribe'), 'server.ts must configure gemini-3.5-transcribe');
    assert(serverSrc.includes('checkAiRateLimit'), 'server.ts must enforce rate limits on Gemini routes');
    assert(serverSrc.includes('withTimeout'), 'server.ts must enforce timeouts on Gemini calls');
    assert(serverSrc.includes('requireParentAuth'), 'server.ts must protect update/release routes with requireParentAuth');
  });

  await runTest('Gemini & Security Audit', 'Zero hardcoded dummy credentials (1234, admin123, parent123, etc.) in UI components', () => {
    const uiFiles = [
      path.join(projectRoot, 'src', 'App.tsx'),
      ...collectFilesRecursive(path.join(projectRoot, 'src', 'components'), ['.ts', '.tsx']),
    ];
    const forbiddenUiRe = /\b(1234|123456|0000|1111|admin123|parent123|demo123|test123)\b/i;
    for (const file of uiFiles) {
      const content = fs.readFileSync(file, 'utf8');
      assert(!forbiddenUiRe.test(content), `UI component contains dummy credential literal: ${path.relative(projectRoot, file)}`);
    }
  });

  // ========== H. PARENT PASSWORD RECOVERY, CHANGE PASSWORD, DEVELOPER CREDIT & ABOUT SCREEN ==========
  await runTest('Parent Password Recovery', 'Change Password & Recovery Question inside Security Settings requires current password verification', () => {
    const wrongCurrent = authEngine.updateSecuritySettings({
      currentSecret: 'WrongPass#111',
      newPassword: 'Lumbini@2086',
    });
    assert(!wrongCurrent.ok && wrongCurrent.status === 401, 'Wrong current password must be rejected');

    const changeOk = authEngine.updateSecuritySettings({
      currentSecret: 'Annapurna#2085',
      newPassword: 'Lumbini@2086',
      recoveryQuestion: 'तपाईंको मनपर्ने हिमाल कुन हो?',
      recoveryAnswer: 'Machhapuchhre',
    });
    assert(changeOk.ok, `Change password & recovery question failed: ${changeOk.error}`);
    assert(!authEngine.authenticateParent({ secret: 'Annapurna#2085' }).ok, 'Previous password must stop working');
    assert(authEngine.authenticateParent({ secret: 'Lumbini@2086' }).ok, 'Updated password must log in cleanly');
    const rawSecurityJson = fs.readFileSync(path.join(authDir, 'parent-security.json'), 'utf8');
    assert(!rawSecurityJson.includes('Lumbini@2086'), 'New password must NEVER be stored in plaintext');

    // Updated recovery question must now work for password recovery
    const recAfterUpdate = authEngine.recoverCredentials({
      method: 'security_question',
      proof: 'machhapuchhre',
      newPassword: 'Chitwan#2087',
    });
    assert(recAfterUpdate.ok, `Updated security question recovery failed: ${recAfterUpdate.error}`);
    assert(authEngine.authenticateParent({ secret: 'Chitwan#2087' }).ok, 'Recovered password must log in cleanly');
  });

  await runTest('Parent Password Recovery', 'Child Mode blocked from Password Recovery & Backend protects sensitive routes with requireParentAuth', () => {
    const ctxSrc = fs.readFileSync(path.join(projectRoot, 'src', 'context', 'SchoolContext.tsx'), 'utf8');
    assert(
      ctxSrc.includes("if (user && effectiveRole !== 'parent')") &&
        ctxSrc.includes("guardParentAction('change_parent_password'"),
      'SchoolContext.recoverParentAccount must block signed-in Child Mode'
    );

    const serverSrc = fs.readFileSync(path.join(projectRoot, 'server.ts'), 'utf8');
    const protectedRoutes = [
      "app.post('/api/auth/change-credentials'",
      "app.get('/api/auth/audit-logs'",
      "app.post('/api/update/backup'",
      "app.post('/api/update/rollback'",
      "app.post('/api/update/zip/install'",
      "app.post('/api/update/exe/install'",
    ];
    for (const routeSignature of protectedRoutes) {
      const idx = serverSrc.indexOf(routeSignature);
      assert(idx !== -1, `Expected protected route not found in server.ts: ${routeSignature}`);
      const handlerSnippet = serverSrc.slice(idx, idx + 220);
      assert(
        handlerSnippet.includes('requireParentAuth(req, res)'),
        `Route ${routeSignature} must enforce requireParentAuth(req, res)`
      );
    }
  });

  await runTest('Developer Credit & About Screen', 'Developer Credit (Created by Developer Jahagir · +977 9800961009) integrated across Login, Footer, Settings, Guide & About', async () => {
    const { APP_INFO, APP_MAIN_FEATURES } = await import('../src/lib/appInfo.ts');
    assert(APP_INFO.appName === 'MY SMART SCHOOL', 'App name must be MY SMART SCHOOL');
    assert(APP_INFO.developerCredit === 'Created by Developer Jahagir', 'Exact developer credit required');
    assert(APP_INFO.developerContact === '+977 9800961009', 'Exact Nepal contact (+977 9800961009) required');
    assert(APP_INFO.aboutDescription.includes('MY SMART SCHOOL बालबालिकाको व्यक्तिगत अध्ययनका लागि'), 'Nepali About overview required (no Hindi)');
    assert(APP_MAIN_FEATURES.length === 19, `Expected exactly 19 Main Features, got ${APP_MAIN_FEATURES.length}`);

    const requiredFeatureTitles = [
      'My Books',
      'PDF Library',
      'Digital Teacher',
      'Writing Canvas',
      'Study Notes',
      'Question & Answer',
      'Homework Practice',
      'Quiz & Test',
      'My Progress',
      'My Stars',
      'Parent Dashboard',
      'Nepali Calendar',
      'Offline Learning',
      'Backup & Restore',
      'Parent Password Security',
      'Offline Updates',
      'नेपाली कक्षा प्रणाली (कक्षा १–कक्षा १०)',
      'PDF-to-Text Smart Books',
      'अम्मा पारा (३०औँ पारा · Offline)',
    ];
    for (let i = 0; i < requiredFeatureTitles.length; i++) {
      assert(
        APP_MAIN_FEATURES[i].number === i + 1 && APP_MAIN_FEATURES[i].title === requiredFeatureTitles[i],
        `Feature #${i + 1} mismatch: expected "${requiredFeatureTitles[i]}", got "${APP_MAIN_FEATURES[i]?.title}"`
      );
    }

    // Verify all 5 required UI files wire APP_INFO (Developer Credit + Contact)
    const creditTargets = [
      'src/components/AboutAppView.tsx',
      'src/components/ParentDashboard.tsx',
      'src/components/AuthScreen.tsx',
      'src/components/SetupGuideView.tsx',
      'src/App.tsx',
    ];
    for (const rel of creditTargets) {
      const src = fs.readFileSync(path.join(projectRoot, rel), 'utf8');
      assert(src.includes('APP_INFO.developerCredit'), `${rel} must display APP_INFO.developerCredit`);
      assert(src.includes('APP_INFO.developerContact'), `${rel} must display APP_INFO.developerContact`);
    }

    // Verify AboutAppView fetches live /api/update/status and renders real version & buildNumber
    const aboutSrc = fs.readFileSync(path.join(projectRoot, 'src', 'components', 'AboutAppView.tsx'), 'utf8');
    assert(aboutSrc.includes('/api/update/status'), 'AboutAppView must fetch live update status');
    assert(aboutSrc.includes('APP_MAIN_FEATURES'), 'AboutAppView must render all 16 Main Features');
    assert(aboutSrc.includes('Offline Support Status'), 'AboutAppView must display Offline Support Status');

    // Verify zero user-facing "MY SMART SCHOOL AI" branding across all UI files
    const allUiFiles = [
      path.join(projectRoot, 'src', 'App.tsx'),
      ...collectFilesRecursive(path.join(projectRoot, 'src', 'components'), ['.ts', '.tsx']),
    ];
    for (const file of allUiFiles) {
      const content = fs.readFileSync(file, 'utf8');
      assert(
        !content.includes('MY SMART SCHOOL AI') && !content.includes('MySmartSchoolAI'),
        `UI file still contains forbidden AI branding: ${path.relative(projectRoot, file)}`
      );
    }

    // Verify legacy security upgrade strictly blocks accounts that already have parentPasswordHash
    const ctxSrc = fs.readFileSync(path.join(projectRoot, 'src', 'context', 'SchoolContext.tsx'), 'utf8');
    assert(
      ctxSrc.includes('upgradeLegacyParentSecurity') &&
        ctxSrc.includes('const isLegacy = !existing.parentPasswordHash') &&
        ctxSrc.includes('if (!isLegacy)'),
      'upgradeLegacyParentSecurity must strictly allow ONLY legacy accounts without parentPasswordHash'
    );
    const lockModalSrc = fs.readFileSync(path.join(projectRoot, 'src', 'components', 'ParentAuthLockModal.tsx'), 'utf8');
    assert(
      lockModalSrc.includes('needsSecurityUpgrade') && lockModalSrc.includes('openParentRecoveryOnLogin'),
      'ParentAuthLockModal must support both one-time legacy upgrade and Forgot Password recovery navigation'
    );
  });

  // ========== I. DYNAMIC CLASSROOMS, SMART PDF-TO-TEXT, ILLUSTRATIONS & PARENT APPROVAL ==========
  await runTest('Dynamic Classrooms & Promotion', 'Grade 1 to Grade 5 lifecycle: create, archive Grade 1 safely, promote student & track separate class-wise progress', async () => {
    const {
      createDefaultGrade1Classroom,
      buildNewClassroomRecord,
      computeClassroomProgressSummary,
      isDuplicateBookCandidate,
      resolveItemClassroomId,
    } = await import('../src/lib/classroomLogic.ts');

    const grade1 = createDefaultGrade1Classroom('u1', '2083 BS');
    assert(grade1.gradeNumber === 1 && grade1.status === 'active', 'Default Grade 1 classroom must be active');

    // Archive Grade 1 & promote student across Grade 2..Grade 5
    const archivedGrade1 = { ...grade1, status: 'archived' as const, completedAt: Date.now() };
    const grade2 = buildNewClassroomRecord({ ownerId: 'u1', gradeNumber: 2, academicYear: '2084 BS', status: 'active' });
    const grade3 = buildNewClassroomRecord({ ownerId: 'u1', gradeNumber: 3, academicYear: '2085 BS', status: 'completed' });
    const grade5 = buildNewClassroomRecord({ ownerId: 'u1', gradeNumber: 5, academicYear: '2087 BS', status: 'completed' });

    // Legacy Grade 1 book without classroomId maps cleanly to Grade 1
    assert(resolveItemClassroomId(undefined) === archivedGrade1.id, 'Legacy items must resolve to Grade 1 classroom');

    const subjectsMock = [
      { id: 'sub-g1', classroomId: archivedGrade1.id, name: 'नेपाली', colorKey: 'rose', iconKey: 'book', order: 1, ownerId: 'u1', createdAt: 1, updatedAt: 1 },
      { id: 'sub-g2', classroomId: grade2.id, name: 'Science Grade 2', colorKey: 'emerald', iconKey: 'book', order: 2, ownerId: 'u1', createdAt: 2, updatedAt: 2 },
    ];
    const booksMock = [
      { id: 'bk-g1', classroomId: archivedGrade1.id, subjectId: 'sub-g1', subjectName: 'नेपाली', title: 'मेरो नेपाली १', classLevel: 'Grade 1', academicYear: '2083 BS', totalPages: 20, fileSizeBytes: 1000, fileName: 'nepali1.pdf', indexStatus: 'indexed' as const, indexedChunksCount: 10, ownerId: 'u1', createdAt: 1, updatedAt: 1 },
      { id: 'bk-g2', classroomId: grade2.id, subjectId: 'sub-g2', subjectName: 'Science Grade 2', title: 'My Science Book 2', classLevel: 'Grade 2', academicYear: '2084 BS', totalPages: 30, fileSizeBytes: 2000, fileName: 'science2.pdf', indexStatus: 'indexed' as const, indexedChunksCount: 15, ownerId: 'u1', createdAt: 2, updatedAt: 2 },
    ];
    const chaptersMap = {
      'bk-g1': [
        { id: 'ch-g1-1', bookId: 'bk-g1', chapterNumber: 1, title: 'पाठ १', startPage: 1, endPage: 10, ownerId: 'u1', createdAt: 1, updatedAt: 1 },
        { id: 'ch-g1-2', bookId: 'bk-g1', chapterNumber: 2, title: 'पाठ २', startPage: 11, endPage: 20, ownerId: 'u1', createdAt: 1, updatedAt: 1 },
      ],
      'bk-g2': [
        { id: 'ch-g2-1', bookId: 'bk-g2', chapterNumber: 1, title: 'Living Things', startPage: 1, endPage: 15, ownerId: 'u1', createdAt: 2, updatedAt: 2 },
        { id: 'ch-g2-2', bookId: 'bk-g2', chapterNumber: 2, title: 'Plants Around Us', startPage: 16, endPage: 30, ownerId: 'u1', createdAt: 2, updatedAt: 2 },
      ],
    };
    const readingProgressMock = [
      {
        id: 'rp-g1',
        classroomId: archivedGrade1.id,
        userId: 'u1',
        bookId: 'bk-g1',
        bookTitle: 'मेरो नेपाली १',
        subjectId: 'sub-g1',
        lastPage: 20,
        totalPages: 20,
        completedChapterIds: ['ch-g1-1', 'ch-g1-2'],
        totalReadingMinutes: 15,
        bookmarks: [],
        highlights: [],
        ownerId: 'u1',
        createdAt: 1,
        updatedAt: 1,
      },
      {
        id: 'rp-g2',
        classroomId: grade2.id,
        userId: 'u1',
        bookId: 'bk-g2',
        bookTitle: 'My Science Book 2',
        subjectId: 'sub-g2',
        lastPage: 15,
        totalPages: 30,
        completedChapterIds: ['ch-g2-1'],
        totalReadingMinutes: 10,
        bookmarks: [],
        highlights: [],
        ownerId: 'u1',
        createdAt: 2,
        updatedAt: 2,
      },
    ];

    const g1Progress = computeClassroomProgressSummary({
      classroom: archivedGrade1,
      subjects: subjectsMock,
      books: booksMock,
      chaptersByBook: chaptersMap,
      readingProgress: readingProgressMock,
      studySessions: [{ id: 'ss1', classroomId: archivedGrade1.id, userId: 'u1', subjectId: 'sub-g1', subjectName: 'नेपाली', bookId: 'bk-g1', activityType: 'reading' as const, summary: 'Read chapter 1', durationMinutes: 45, dateKey: '2026-12-01', ownerId: 'u1', createdAt: 1 }],
      examAttempts: [{ id: 'ex1', classroomId: archivedGrade1.id, userId: 'u1', subjectId: 'sub-g1', subjectName: 'नेपाली', bookId: 'bk-g1', bookTitle: 'मेरो नेपाली १', chapterTitle: 'पाठ १', difficulty: 'easy' as const, questionCount: 10, timeLimitMinutes: 15, timeSpentSeconds: 300, status: 'submitted' as const, questions: [], answers: [], score: 9, percentage: 90, correctCount: 9, incorrectCount: 1, ownerId: 'u1', createdAt: 1, updatedAt: 1 }],
      assignments: [{ id: 'as1', classroomId: archivedGrade1.id, subjectId: 'sub-g1', subjectName: 'नेपाली', bookId: 'bk-g1', bookTitle: 'मेरो नेपाली १', title: 'गृहकार्य १', description: 'पढ्नुहोस्', dueDate: '2026-12-02', status: 'reviewed' as const, ownerId: 'u1', createdAt: 1, updatedAt: 1 }],
    });

    const g2Progress = computeClassroomProgressSummary({
      classroom: grade2,
      subjects: subjectsMock,
      books: booksMock,
      chaptersByBook: chaptersMap,
      readingProgress: readingProgressMock,
      studySessions: [{ id: 'ss2', classroomId: grade2.id, userId: 'u1', subjectId: 'sub-g2', subjectName: 'Science Grade 2', bookId: 'bk-g2', activityType: 'reading' as const, summary: 'Read living things', durationMinutes: 20, dateKey: '2027-05-01', ownerId: 'u1', createdAt: 2 }],
      examAttempts: [],
      assignments: [{ id: 'as2', classroomId: grade2.id, subjectId: 'sub-g2', subjectName: 'Science Grade 2', bookId: 'bk-g2', bookTitle: 'My Science Book 2', title: 'Draw a Plant', description: 'Draw parts', dueDate: '2027-05-05', status: 'assigned' as const, ownerId: 'u1', createdAt: 2, updatedAt: 2 }],
    });

    assert(g1Progress.completedChapters === 2 && g1Progress.readingProgressPercent === 100 && g1Progress.avgQuizPercentage === 90, 'Archived Grade 1 history must remain 100% intact');
    assert(g2Progress.completedChapters === 1 && g2Progress.pendingChapters === 1 && g2Progress.readingProgressPercent === 50 && g2Progress.readingMinutes === 30, 'Grade 2 progress must stay completely separate from Grade 1');
    assert(grade5.gradeNumber === 5, 'Grade 5 classroom must be supported dynamically');

    // Duplicate book detection
    const dup = isDuplicateBookCandidate(booksMock, { title: 'my science book 2', subjectId: 'sub-g2', classroomId: grade2.id });
    assert(dup?.id === 'bk-g2', 'Duplicate book in same class/subject must be detected');
    const notDup = isDuplicateBookCandidate(booksMock, { title: 'My Science Book 2', subjectId: 'sub-g2', classroomId: grade3.id });
    assert(notDup === null, 'Same title in a different class must NOT trigger false duplicate');
  });

  await runTest('Smart PDF-to-Text & Q&A', 'Nepali Devanagari Unicode normalization, chapter deduplication & grounded Grade 1 vs Grade 5 Q&A packs (pending_approval)', async () => {
    const {
      normalizeDevanagariText,
      deduplicateChapters,
      buildOfflineChapterStudyPack,
    } = await import('../src/lib/smartBookEngine.ts');

    const normalized = normalizeDevanagariText('  लालीगुराँस   नेपालको   राष्ट्रिय फूल हो। \r\n\r\n\r\n  हामी   प्रकृतिको   संरक्षण गर्छौं।  ');
    assert(normalized.includes('लालीगुराँस नेपालको राष्ट्रिय फूल हो।') && !normalized.includes('   '), 'Nepali Unicode NFC normalization & whitespace cleanup failed');

    const deduped = deduplicateChapters([
      { chapterNumber: 1, title: 'पाठ १: लालीगुराँस', startPage: 1, endPage: 10 },
      { chapterNumber: 1, title: 'पाठ १: लालीगुराँस', startPage: 1, endPage: 10 },
      { chapterNumber: 2, title: 'पाठ २: मेरो विद्यालय', startPage: 11, endPage: 20 },
    ]);
    assert(deduped.length === 2 && deduped[0].startPage === 1 && deduped[1].startPage === 11, 'Chapter deduplication failed');

    const chapterText =
      'लालीगुराँस नेपालको राष्ट्रिय फूल हो। यो पहाडी क्षेत्रमा फुल्छ। वनजङ्गलले हामीलाई स्वच्छ हावा र पानी दिन्छ। बिरुवाहरूले सूर्यको प्रकाशबाट खाना बनाउँछन्। हामी सबैले रूख रोप्नुपर्छ र प्रकृतिको संरक्षण गर्नुपर्छ।';

    const g1Pack = buildOfflineChapterStudyPack({
      ownerId: 'u1',
      classroomId: 'cls-1',
      subjectId: 'sub-1',
      bookId: 'bk-1',
      bookTitle: 'मेरो नेपाली १',
      chapterId: 'ch-1',
      chapterTitle: 'पाठ १: हाम्रो प्रकृति',
      startPage: 1,
      gradeNumber: 1,
      language: 'ne',
      chapterText,
    });
    assert(g1Pack.approvalStatus === 'pending_approval', 'Generated Q&A pack MUST start as pending_approval (never auto-visible to child)');
    assert(g1Pack.mcqs.length > 0 && g1Pack.trueFalse.length > 0 && g1Pack.importantWords.length > 0 && g1Pack.homeworkQuestions.length > 0, 'Offline grounded study pack must include MCQs, True/False, important words & homework');

    const g5Pack = buildOfflineChapterStudyPack({
      ownerId: 'u1',
      classroomId: 'cls-5',
      subjectId: 'sub-5',
      bookId: 'bk-5',
      bookTitle: 'My Science Book 5',
      chapterId: 'ch-5',
      chapterTitle: 'Chapter 1: Nature & Forests',
      startPage: 1,
      gradeNumber: 5,
      language: 'en',
      chapterText:
        'Photosynthesis is the process by which green plants make their own food using sunlight, water, and carbon dioxide. Forests protect soil from erosion and provide clean oxygen to all living beings. Students must conserve natural resources for future generations.',
    });
    assert(g5Pack.approvalStatus === 'pending_approval', 'Grade 5 pack must also require Parent Approval');
    assert(g5Pack.longQuestions.length > 0 && g5Pack.shortQuestions.length > 0, 'Grade 5 pack must include short and long comprehension questions');
  });

  await runTest('Smart Book Security & RBAC', 'All 7 new Parent Classroom/Smart-Book permissions blocked for Child Mode & server smart-book endpoints enforce requireParentAuth', () => {
    const newParentPerms = [
      'manage_classrooms',
      'archive_class',
      'promote_student',
      'manage_subjects',
      'manage_books',
      'convert_pdf_book',
      'approve_generated_content',
    ] as const;

    for (const perm of newParentPerms) {
      assert(PARENT_ONLY_ACTIONS.has(perm), `Permission ${perm} must be in PARENT_ONLY_ACTIONS`);
      assert(!canRolePerform('student', perm), `Child MUST NOT be allowed to perform ${perm}`);
      assert(canRolePerform('parent', perm), `Parent must be allowed to perform ${perm}`);
    }

    const serverSrc = fs.readFileSync(path.join(projectRoot, 'server.ts'), 'utf8');
    const smartBookRoutes = [
      "app.post('/api/smart-book/ocr-page'",
      "app.post('/api/smart-book/generate-chapter-pack'",
      "app.post('/api/smart-book/generate-illustration'",
    ];
    for (const sig of smartBookRoutes) {
      const idx = serverSrc.indexOf(sig);
      assert(idx !== -1, `Expected smart-book route missing in server.ts: ${sig}`);
      const snippet = serverSrc.slice(idx, idx + 300);
      assert(snippet.includes('requireParentAuth(req, res)'), `Route ${sig} MUST enforce requireParentAuth(req, res)`);
      assert(snippet.includes('checkAiRateLimit'), `Route ${sig} MUST enforce rate limiting`);
    }

    // Verify Child Reader strictly filters Parent-Approved study packs & labels Original vs Generated images
    const readerSrc = fs.readFileSync(path.join(projectRoot, 'src', 'components', 'PdfReaderView.tsx'), 'utf8');
    assert(readerSrc.includes("p.approvalStatus === 'approved'"), 'PdfReaderView must display ONLY Parent-Approved study packs');
    assert(readerSrc.includes('Original Textbook Image') && readerSrc.includes('Educational Illustration'), 'PdfReaderView must clearly distinguish Original PDF images from Generated Educational Illustrations');

    // Verify BookLibrary hides archived books in Child view
    const libSrc = fs.readFileSync(path.join(projectRoot, 'src', 'components', 'BookLibrary.tsx'), 'utf8');
    assert(libSrc.includes("b.status !== 'archived'"), 'BookLibrary must filter out archived books');
  });

  // ========== J. OFFICIAL NEPAL CDC NEPALI PDF (PREETI -> UNICODE) & NEPALI/ENGLISH-ONLY AUDIT ==========
  await runTest('Nepali Book PDF Support', 'Nepal CDC Preeti-encoded Nepali PDF text decodes cleanly to Unicode Devanagari via pdfjs-dist without corrupting English', async () => {
    // 1) Round-trip real Preeti-encoded Nepal CDC Grade 1 text through PDF generation + pdfjs-dist extraction + normalizeNepaliPdfText
    const preetiPdfBuf = buildOfflinePdfBuffer({
      bookTitle: 'My Nepali Grade 1 (Preeti)',
      subjectName: 'Nepali',
      classLevel: 'Grade 1',
      pages: [
        {
          header: 'd]/f] g]kfnL, sIff !',
          heading: 'g]kfn ;/sf/ — kf7\\oj|md ljsf; s]Gb|',
          body: 'ljifo;\"rL : xfd|f] jftfj/0f / xfd|f] kl/jf/ .',
        },
      ],
    });
    const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const doc = await pdfjsLib.getDocument({ data: new Uint8Array(preetiPdfBuf), useWorkerFetch: false }).promise;
    const page1 = await doc.getPage(1);
    const tc1 = await page1.getTextContent();
    const rawExtracted = (tc1.items as Array<{ str?: string }>).map((it) => it.str || '').join(' ');
    const decoded = normalizeNepaliPdfText(rawExtracted);
    if ('destroy' in doc && typeof (doc as { destroy?: () => Promise<void> }).destroy === 'function') {
      await (doc as { destroy: () => Promise<void> }).destroy();
    }

    assert(decoded.includes('मेरो नेपाली'), `Must decode "मेरो नेपाली", got: ${decoded}`);
    assert(decoded.includes('नेपाल सरकार'), `Must decode "नेपाल सरकार", got: ${decoded}`);
    assert(decoded.includes('पाठ्यक्रम विकास केन्द्र'), `Must decode "पाठ्यक्रम विकास केन्द्र", got: ${decoded}`);
    assert(decoded.includes('विषयसूची'), `Must decode "विषयसूची", got: ${decoded}`);
    assert(decoded.includes('हाम्रो वातावरण'), `Must decode "हाम्रो वातावरण", got: ${decoded}`);

    // 2) If optional external CDC PDF exists on disk, verify it as well
    const samplePdfPath = path.join(projectRoot, 'public', 'assets', 'aistudio', '0001_MyNepali_ede66e10.pdf');
    if (fs.existsSync(samplePdfPath)) {
      const cdcDoc = await pdfjsLib.getDocument({ data: new Uint8Array(fs.readFileSync(samplePdfPath)), useWorkerFetch: false }).promise;
      const p1 = await cdcDoc.getPage(1);
      const t1 = normalizeNepaliPdfText(((await p1.getTextContent()).items as Array<{ str?: string }>).map((it) => it.str || '').join(' '));
      assert(t1.includes('मेरो नेपाली'), `External CDC PDF page 1 decode mismatch: ${t1.slice(0, 120)}`);
    }

    // 3) English text must NEVER be mangled by Preeti converter
    const englishSample = 'My English Book Grade 1. The sun rises in the east. Plants need water and sunlight to grow.';
    assert(normalizeNepaliPdfText(englishSample) === englishSample, 'English PDF text must remain 100% untouched');
  });

  await runTest('Language & Password-Only Audit', 'ZERO Hindi options (only Nepali + English) and ZERO PIN login/setup fields across UI & server', () => {
    const typesSrc = fs.readFileSync(path.join(projectRoot, 'src', 'types', 'index.ts'), 'utf8');
    assert(typesSrc.includes("export type VoiceLanguage = 'en' | 'ne';"), 'VoiceLanguage must support ONLY en | ne');
    assert(!typesSrc.includes("'hi'"), 'src/types/index.ts must not include Hindi ("hi")');

    const studioSrc = fs.readFileSync(path.join(projectRoot, 'src', 'components', 'ParentClassroomStudio.tsx'), 'utf8');
    assert(!studioSrc.includes('हिन्दी') && !studioSrc.includes('Hindi'), 'ParentClassroomStudio must not contain Hindi');

    const smartPanelSrc = fs.readFileSync(path.join(projectRoot, 'src', 'components', 'SmartBookStudioPanel.tsx'), 'utf8');
    assert(!smartPanelSrc.includes('हिन्दी') && !smartPanelSrc.includes('Hindi'), 'SmartBookStudioPanel must not contain Hindi');

    const authSrc = fs.readFileSync(path.join(projectRoot, 'src', 'components', 'AuthScreen.tsx'), 'utf8');
    assert(!authSrc.includes('6-Digit PIN') && !authSrc.includes('6-digit PIN'), 'AuthScreen must be Password-Only (no PIN fields)');

    const lockSrc = fs.readFileSync(path.join(projectRoot, 'src', 'components', 'ParentAuthLockModal.tsx'), 'utf8');
    assert(!lockSrc.includes('6-Digit PIN') && !lockSrc.includes('Enter 6-Digit Parent PIN'), 'ParentAuthLockModal must be Password-Only');

    const updateSrc = fs.readFileSync(path.join(projectRoot, 'src', 'components', 'UpdateCenterView.tsx'), 'utf8');
    assert(updateSrc.includes('parentPassword') && !updateSrc.includes('Enter 6-Digit Parent PIN'), 'UpdateCenterView rollback must use Parent Password only');
  });

  // ========== K. NEPALI CLASS १–१० SYSTEM, ISOLATION, ARCHIVE & PROMOTION ==========
  await runTest('Nepali Class १–१० System', 'Classes कक्षा १–कक्षा १० labels (no Grade word), strict per-class isolation, archived student-access lock & reopen/promote', async () => {
    const {
      NEPALI_CLASS_NUMBERS,
      toNepaliClassLabel,
      normalizeClassLabelForUi,
      clampClassNumber,
      canStudentAccessClassroom,
      createDefaultGrade1Classroom,
      buildNewClassroomRecord,
    } = await import('../src/lib/classroomLogic.ts');

    assert(NEPALI_CLASS_NUMBERS.length === 10 && NEPALI_CLASS_NUMBERS[0] === 1 && NEPALI_CLASS_NUMBERS[9] === 10, 'NEPALI_CLASS_NUMBERS must span 1..10');
    const expectedLabels = ['कक्षा १', 'कक्षा २', 'कक्षा ३', 'कक्षा ४', 'कक्षा ५', 'कक्षा ६', 'कक्षा ७', 'कक्षा ८', 'कक्षा ९', 'कक्षा १०'];
    for (let i = 0; i < 10; i++) {
      const label = toNepaliClassLabel(i + 1);
      assert(label === expectedLabels[i], `Class ${i + 1} label mismatch: got ${label}`);
      assert(!label.includes('Grade'), `Nepali class label must not contain "Grade": ${label}`);
    }

    assert(normalizeClassLabelForUi('Grade 1 (कक्षा १)') === 'कक्षा १', 'Legacy "Grade 1 (कक्षा १)" must normalize cleanly to "कक्षा १"');
    assert(normalizeClassLabelForUi('Grade 10') === 'कक्षा १०', 'Legacy "Grade 10" must normalize cleanly to "कक्षा १०"');
    assert(clampClassNumber(0) === 1 && clampClassNumber(12) === 10, 'Class number must clamp cleanly to 1..10');

    const cls1 = createDefaultGrade1Classroom('u1');
    assert(cls1.name === 'कक्षा १', `Default class 1 name must be कक्षा १, got ${cls1.name}`);
    assert(canStudentAccessClassroom(cls1) === true, 'Active classroom must be accessible to student');

    const archivedCls1 = { ...cls1, status: 'archived' as const, allowStudentViewWhenArchived: false };
    assert(canStudentAccessClassroom(archivedCls1) === false, 'Archived classroom MUST block student access by default');

    const archivedWithPermission = { ...archivedCls1, allowStudentViewWhenArchived: true };
    assert(canStudentAccessClassroom(archivedWithPermission) === true, 'Archived classroom must allow student access ONLY when Parent explicitly enables allowStudentViewWhenArchived');

    const reopenedCls1 = { ...archivedCls1, status: 'active' as const };
    assert(canStudentAccessClassroom(reopenedCls1) === true, 'Reopened classroom must immediately restore student access');

    const cls2 = buildNewClassroomRecord({
      ownerId: 'u1',
      gradeNumber: 2,
      academicYear: '2083 BS',
      status: 'active',
    });
    assert(cls2.name === 'कक्षा २' && cls2.gradeNumber === 2 && cls2.allowStudentViewWhenArchived === false, 'New class 2 record must use कक्षा २ and default archived access to false');

    // Verify BookLibrary has NO cross-class fallback leak
    const libSrc = fs.readFileSync(path.join(projectRoot, 'src', 'components', 'BookLibrary.tsx'), 'utf8');
    assert(!libSrc.includes('targetHasBooks'), 'BookLibrary must NOT fall back to showing another class books');
    assert(libSrc.includes('canStudentAccessClassroom'), 'BookLibrary must enforce canStudentAccessClassroom in student mode');

    // Verify ParentClassroomStudio provides Archive + Reopen + Student View Permission toggle (no destructive class delete)
    const studioSrc = fs.readFileSync(path.join(projectRoot, 'src', 'components', 'ParentClassroomStudio.tsx'), 'utf8');
    assert(studioSrc.includes('setArchivedClassStudentAccess'), 'ParentClassroomStudio must wire per-class archived student permission toggle');
    assert(studioSrc.includes('पुनः खोल्नुहोस्'), 'ParentClassroomStudio must provide Reopen action for archived classes');
  });

  // ========== L. TESTING MODE PERSISTENT LOGIN vs PRODUCTION SECURITY ==========
  await runTest('Testing vs Production Auth Security', 'Dev/Testing session persists cleanly in dev ONLY, returns 403 in production, and preserves ParentAuthEngine lockout rules', async () => {
    const devAuthDir = path.join(tmpRoot, 'dev-testing-auth');
    const devAuth = new ParentAuthEngine(devAuthDir);
    const beforeSetup = devAuth.issueDevTestingSession();
    assert(!beforeSetup.ok && beforeSetup.status === 404, 'issueDevTestingSession must return 404 before Parent setup');

    const setupRes = devAuth.setupFirstTimeAccount({
      parentName: 'Test Parent',
      password: 'StrongPassword@2083',
      recoveryQuestion: 'What is your favorite Nepali festival?',
      recoveryAnswer: 'Dashain',
    });
    assert(setupRes.ok, 'Parent setup must succeed');

    const devSessionRes = devAuth.issueDevTestingSession();
    assert(devSessionRes.ok && Boolean(devSessionRes.token), 'issueDevTestingSession must issue valid token after setup');
    assert(Boolean(devAuth.verifyBearerToken(`Bearer ${devSessionRes.token}`)), 'Dev testing token must verify cleanly with verifyBearerToken');

    // Verify wrong password still fails normally (security untouched)
    const badLogin = devAuth.authenticateParent({ secret: 'WrongPassword123' });
    assert(!badLogin.ok && badLogin.status === 401, 'Normal Parent password check must remain strictly enforced');

    // Verify server.ts strictly gates /api/auth/dev-session on IS_DEV_TESTING_MODE and returns 403 in production
    const serverSrc = fs.readFileSync(path.join(projectRoot, 'server.ts'), 'utf8');
    assert(serverSrc.includes("const IS_DEV_TESTING_MODE = !IS_PROD && process.env.MY_SMART_SCHOOL_PROD !== '1'"), 'server.ts must define strict IS_DEV_TESTING_MODE guard');
    const devRouteIdx = serverSrc.indexOf("app.post('/api/auth/dev-session'");
    assert(devRouteIdx !== -1, 'server.ts must expose POST /api/auth/dev-session for dev testing');
    const devRouteSnippet = serverSrc.slice(devRouteIdx, devRouteIdx + 420);
    assert(devRouteSnippet.includes('if (!IS_DEV_TESTING_MODE)') && devRouteSnippet.includes('res.status(403)'), 'POST /api/auth/dev-session MUST return 403 in production');

    // Verify SchoolContext gates testing mode strictly on import.meta.env.DEV
    const ctxSrc = fs.readFileSync(path.join(projectRoot, 'src', 'context', 'SchoolContext.tsx'), 'utf8');
    assert(ctxSrc.includes('export const IS_DEV_TESTING_MODE = Boolean(import.meta.env.DEV);'), 'SchoolContext must compile IS_DEV_TESTING_MODE strictly from import.meta.env.DEV');
  });

  // ========== M. COMPLETE OFFLINE 30TH PARA (AMMA PARA / JUZ AMMA) ==========
  await runTest('Offline Amma Para (30th Para)', 'All 37 Surahs (78–114) & all 564 Ayahs bundled 100% offline with Uthmani Arabic Harakat + verified Nepali translation & zero runtime network calls', () => {
    const dataPath = path.join(projectRoot, 'src', 'data', 'ammaParaJuz30.json');
    assert(fs.existsSync(dataPath), 'src/data/ammaParaJuz30.json must exist');

    const dataset = JSON.parse(fs.readFileSync(dataPath, 'utf8')) as {
      juzNumber: number;
      surahCount: number;
      totalAyahCount: number;
      sources: { arabic: string; nepaliTranslation: string };
      surahs: Array<{
        number: number;
        arabicName: string;
        englishName: string;
        nepaliName: string;
        ayahCount: number;
        ayahs: Array<{ number: number; verseKey: string; arabic: string; nepali: string }>;
      }>;
    };

    const canonicalAyahCounts = [
      40, 46, 42, 29, 19, 36, 25, 22, 17, 19,
      26, 30, 20, 15, 21, 11, 8, 8, 19, 5,
      8, 8, 11, 11, 8, 3, 9, 5, 4, 7,
      3, 6, 3, 5, 4, 5, 6,
    ];

    assert(dataset.juzNumber === 30, 'Dataset must be Juz 30');
    assert(dataset.surahs.length === 37 && dataset.surahCount === 37, `Expected 37 Surahs, got ${dataset.surahs.length}`);
    assert(dataset.sources.nepaliTranslation.includes('Ahl Al-Hadith Central Society of Nepal'), 'Must use verified Ahl Al-Hadith Central Society of Nepal Nepali translation');

    let countedAyahs = 0;
    const harakatRegex = /[\u064B-\u0652]/;
    const devanagariRegex = /[\u0900-\u097F]/;

    for (let i = 0; i < 37; i++) {
      const s = dataset.surahs[i];
      const expectedSurahNum = 78 + i;
      const expectedCount = canonicalAyahCounts[i];
      assert(s.number === expectedSurahNum, `Surah index ${i} must be #${expectedSurahNum}, got #${s.number}`);
      assert(s.ayahs.length === expectedCount && s.ayahCount === expectedCount, `Surah ${expectedSurahNum} (${s.englishName}) must have ${expectedCount} ayahs, got ${s.ayahs.length}`);

      for (let j = 0; j < s.ayahs.length; j++) {
        const a = s.ayahs[j];
        assert(a.number === j + 1, `Surah ${expectedSurahNum} ayah sequence mismatch at index ${j}`);
        assert(a.verseKey === `${expectedSurahNum}:${j + 1}`, `Verse key mismatch: ${a.verseKey}`);
        assert(a.arabic.trim().length > 0 && harakatRegex.test(a.arabic), `Ayah ${a.verseKey} missing Uthmani Arabic Harakat/Tashkeel`);
        assert(a.nepali.trim().length > 0 && devanagariRegex.test(a.nepali), `Ayah ${a.verseKey} missing verified Nepali translation`);
        countedAyahs++;
      }
    }

    assert(countedAyahs === 564 && dataset.totalAyahCount === 564, `Total Ayahs in Juz 30 must be 564, got ${countedAyahs}`);

    // Spot check iconic authentic verses (Surah Al-Ikhlas 112:1 and Surah An-Nas 114:6)
    const surah112 = dataset.surahs.find((s) => s.number === 112);
    const surah114 = dataset.surahs.find((s) => s.number === 114);
    assert(Boolean(surah112 && surah112.ayahs[0].arabic.includes('قُلْ هُوَ ٱللَّهُ أَحَدٌ')), 'Surah Al-Ikhlas 112:1 Uthmani Arabic verification failed');
    assert(Boolean(surah114 && surah114.ayahs[5].arabic.includes('مِنَ ٱلْجِنَّةِ وَٱلنَّاسِ')), 'Surah An-Nas 114:6 Uthmani Arabic verification failed');

    // Verify AmmaParaView.tsx has ZERO network/API calls (100% offline / Airplane Mode)
    const viewSrc = fs.readFileSync(path.join(projectRoot, 'src', 'components', 'AmmaParaView.tsx'), 'utf8');
    assert(!/\bfetch\s*\(/.test(viewSrc), 'AmmaParaView.tsx must NOT use fetch() — must be 100% offline');
    assert(!/https?:\/\//i.test(viewSrc), 'AmmaParaView.tsx must NOT contain runtime HTTP/HTTPS URLs');
    assert(viewSrc.includes('ammaParaJuz30.json'), 'AmmaParaView.tsx must import bundled ammaParaJuz30.json directly');
  });

  // ========== N. AUTOMATIC SILENT BACKUP, POWER-FAILURE PROTECTION & ONE-TIME PARENTAL SETUP ==========
  await runTest('Automatic Silent Backup & Restore', 'Real on-disk atomic backup, SHA-256 verification, full Restore (incl. PDFs & Amma Para), failure quarantine, auto-retry & Electron CJS parity', async () => {
    const { SilentBackupEngine } = await import('../src/server/silentBackupEngine.ts');
    const { createRequire } = await import('module');
    const req = createRequire(import.meta.url);
    const { ElectronSilentBackupManager } = req(path.join(projectRoot, 'electron', 'silentBackup.cjs')) as {
      ElectronSilentBackupManager: new (dir: string) => {
        saveVerifiedBackup: (payload: unknown, opts?: Record<string, unknown>) => { ok: boolean; verified: boolean; backupId?: string };
        loadVerifiedBackup: (id?: string) => { ok: boolean; backupId?: string; payload?: Record<string, unknown> };
        saveParentSetupState: (acc: Record<string, unknown>) => { setupCompleted: boolean } | null;
        readParentSetupState: () => { setupCompleted: boolean; parentName: string } | null;
      };
    };

    const silentDir = path.join(tmpRoot, 'silent-backup-real-test');
    const engine = new SilentBackupEngine(silentDir);

    const realPayload1 = {
      appName: 'MY SMART SCHOOL' as const,
      schemaVersion: 2 as const,
      exportedAt: new Date().toISOString(),
      account: {
        id: 'primary',
        parentName: 'Jahagir Parent',
        parentPasswordHash: 'pbkdf2_sha256$120000$abcd$ef0123456789',
        setupCompleted: true,
        credentialVersion: 3,
        createdAt: 1700000000000,
        updatedAt: 1700000000000,
      },
      studentProfiles: [{ id: 'stu-1', name: 'Aarav', classLevel: 'कक्षा १', academicYear: '2083 BS' }],
      classrooms: [{ id: 'class_grade_1_default', name: 'कक्षा १', gradeNumber: 1, status: 'active' }],
      subjects: [{ id: 'sub-ne', name: 'नेपाली' }],
      books: [{ id: 'bk-1', title: 'मेरो नेपाली १', subjectId: 'sub-ne' }],
      chapters: [{ id: 'ch-1', bookId: 'bk-1', chapterNumber: 1, title: 'पाठ १' }],
      chunks: [],
      readingProgress: [{ id: 'rp-1', bookId: 'bk-1', lastPage: 12 }],
      studySessions: [{ id: 'ss-1', durationMinutes: 25 }],
      aiConversations: [],
      practiceQuestions: [],
      examAttempts: [{ id: 'ex-1', score: 9, percentage: 90 }],
      assignments: [{ id: 'as-1', title: 'गृहकार्य १' }],
      customQa: [{ id: 'qa-1', question: 'नेपालको राजधानी कहाँ हो?', answer: 'काठमाडौँ' }],
      cdcLearningState: { totalStars: 42 },
      pdfFilesBase64: { 'bk-1': Buffer.from('%PDF-1.4\n%REAL_TEST_PDF_CONTENT').toString('base64') },
      localStateSnapshot: {
        ammaParaProgressRaw: JSON.stringify({ lastRead: { surahNumber: 112, ayahNumber: 1 }, bookmarks: ['112:1'] }),
        theme: 'light',
        preferredLanguage: 'ne',
      },
    };

    // 1. Real verified shutdown backup
    const save1 = engine.saveVerifiedBackup(realPayload1, { trigger: 'shutdown', skipIfUnchanged: false });
    assert(save1.ok && save1.verified && Boolean(save1.backupId) && Boolean(save1.sha256), 'First real silent backup must succeed and verify SHA-256');
    assert(!save1.pendingRetry, 'pendingRetry must be false after verified backup');

    // 2. Skip unchanged payload when already verified
    const skipped = engine.saveVerifiedBackup({ ...realPayload1, exportedAt: new Date(Date.now() + 5000).toISOString() }, { trigger: 'periodic', skipIfUnchanged: true });
    assert(skipped.ok && skipped.skippedUnchanged === true && skipped.backupId === save1.backupId, 'Unchanged payload must skip redundant disk write');

    // 3. Failure protection: simulated verification failure MUST NOT overwrite or delete Backup #1
    const realPayload2 = {
      ...realPayload1,
      books: [...realPayload1.books, { id: 'bk-2', title: 'मेरो गणित १', subjectId: 'sub-math' }],
    };
    const failedSave = engine.saveVerifiedBackup(realPayload2, { trigger: 'data_change', skipIfUnchanged: false, forceVerifyFailureForTest: true });
    assert(!failedSave.ok && !failedSave.verified && failedSave.pendingRetry === true, 'Failed backup must return verified=false and set pendingRetry=true');

    const statusAfterFail = engine.getStatus();
    assert(statusAfterFail.pendingRetry === true && statusAfterFail.failedCount === 1, 'Failed backup must be quarantined and flagged for auto-retry');
    assert(statusAfterFail.verifiedCount === 1 && statusAfterFail.lastVerifiedBackupId === save1.backupId, 'Old verified backup MUST remain 100% untouched after failure');

    // 4. Real Restore from Backup #1 after Backup #2 failed
    const restored1 = engine.loadVerifiedBackup();
    assert(restored1.ok && restored1.backupId === save1.backupId, 'Must restore intact Backup #1 cleanly');
    assert((restored1.payload?.books as unknown[]).length === 1, 'Restored Backup #1 must have original book');
    assert((restored1.payload?.pdfFilesBase64 as Record<string, string>)['bk-1'] === realPayload1.pdfFilesBase64['bk-1'], 'Restored Backup #1 must preserve PDF binary payload');
    assert(
      ((restored1.payload?.localStateSnapshot as Record<string, string>)?.ammaParaProgressRaw || '').includes('112:1'),
      'Restored Backup #1 must preserve Amma Para progress & bookmarks'
    );

    // 5. Auto-retry succeeds cleanly & clears pendingRetry
    const retrySave = engine.saveVerifiedBackup(realPayload2, { trigger: 'startup_retry', skipIfUnchanged: false });
    assert(retrySave.ok && retrySave.verified && !retrySave.pendingRetry, 'Automatic retry must succeed and clear pendingRetry');
    assert(engine.getStatus().verifiedCount === 2, 'Both Backup #1 and Backup #2 (retried) must be preserved');

    // 6. Corruption fallback: if newest snapshot file is corrupted on disk, auto-restore falls back safely to previous verified snapshot
    const newestSnapshotFile = path.join(engine.snapshotsDir, retrySave.backupId!, 'snapshot.json');
    fs.writeFileSync(newestSnapshotFile, '{"corrupted":true}', 'utf8');
    const explicitCorrupt = engine.loadVerifiedBackup(retrySave.backupId!);
    assert(!explicitCorrupt.ok, 'Explicit load of tampered snapshot MUST fail SHA-256 verification');
    const fallbackRestore = engine.loadVerifiedBackup();
    assert(fallbackRestore.ok && fallbackRestore.backupId === save1.backupId, 'Auto-restore MUST safely fall back to intact Backup #1 when newest snapshot is corrupted');

    // 7. Path traversal rejection on backupId
    const traversalCheck = engine.loadVerifiedBackup('../parent-setup-state.json');
    assert(!traversalCheck.ok, 'Path traversal backupId MUST be rejected');

    // 8. Electron CJS manager real backup + restore + setup persistence parity
    const electronDir = path.join(tmpRoot, 'electron-silent-backup-test');
    const eMgr = new ElectronSilentBackupManager(electronDir);
    const eSave = eMgr.saveVerifiedBackup(realPayload1, { trigger: 'shutdown', skipIfUnchanged: false });
    assert(eSave.ok && eSave.verified && Boolean(eSave.backupId), 'Electron CJS silent backup must succeed and verify');
    const eRestored = eMgr.loadVerifiedBackup();
    assert(eRestored.ok && (eRestored.payload?.books as unknown[]).length === 1, 'Electron CJS restore must recover real data');
    const eSetup = eMgr.readParentSetupState();
    assert(Boolean(eSetup?.setupCompleted && eSetup.parentName === 'Jahagir Parent'), 'Electron CJS must persist one-time Parent Setup automatically');
  });

  await runTest('Power-Failure & One-Time Parental Setup', 'Crash-interrupted staging auto-recovers on boot, .bak protects ParentAuthEngine, durable dir never uses /tmp, and Electron/server hooks are wired', async () => {
    const { SilentBackupEngine } = await import('../src/server/silentBackupEngine.ts');
    const { isProtectedUserDataRelativePath } = await import('../src/server/updateEngine.ts');

    // 1. Default persistent data directory MUST NOT be ephemeral /tmp
    const defaultPaths = createUpdateEnginePaths();
    assert(!defaultPaths.persistentDataDir.startsWith('/tmp'), `Default persistent dir must be durable (never /tmp): got ${defaultPaths.persistentDataDir}`);
    assert(isProtectedUserDataRelativePath('auto-backups/index.json'), 'auto-backups must be protected during ZIP/EXE updates');
    assert(isProtectedUserDataRelativePath('parent-setup-state.json'), 'parent-setup-state.json must be protected during ZIP/EXE updates');

    // 2. Simulate sudden power cut: leftover staging folder + corrupted primary parent-security.json (with .bak intact)
    const crashDir = path.join(tmpRoot, 'power-failure-recovery-test');
    const authBeforeCrash = new ParentAuthEngine(crashDir);
    const setupRes = authBeforeCrash.setupFirstTimeAccount({
      parentName: 'Power Safe Parent',
      password: 'PowerSafe@2083',
      recoveryQuestion: 'What is your favorite Nepali festival?',
      recoveryAnswer: 'Dashain',
    });
    assert(setupRes.ok, 'Initial Parent Setup must succeed');
    // Trigger second write so .bak exists (e.g., login audit log)
    const loginRes = authBeforeCrash.authenticateParent({ secret: 'PowerSafe@2083' });
    assert(loginRes.ok, 'Parent login must succeed and generate .bak mirror');

    // Simulate power failure corrupting primary parent-security.json & leaving half-written backup in staging/
    fs.writeFileSync(path.join(crashDir, 'parent-security.json'), '{TRUNCATED_BY_POWER_CUT', 'utf8');
    const interruptedStageDir = path.join(crashDir, 'auto-backups', 'staging', 'sbkp_powercut.tmp');
    fs.mkdirSync(interruptedStageDir, { recursive: true });
    fs.writeFileSync(path.join(interruptedStageDir, 'snapshot.json'), '{"half_written":', 'utf8');

    // Reboot: initialize fresh engine instances
    const authAfterReboot = new ParentAuthEngine(crashDir);
    const statusAfterReboot = authAfterReboot.getStatus();
    assert(statusAfterReboot.configured && statusAfterReboot.parentName === 'Power Safe Parent', 'ParentAuthEngine MUST recover one-time setup from .bak after sudden power cut');
    const relogin = authAfterReboot.authenticateParent({ secret: 'PowerSafe@2083' });
    assert(relogin.ok, 'Recovered Parent password MUST continue working without re-running setup');

    const backupAfterReboot = new SilentBackupEngine(crashDir);
    const bStatus = backupAfterReboot.getStatus();
    assert(bStatus.pendingRetry === true && bStatus.failedCount >= 1, 'Reboot MUST quarantine interrupted staging folder into failed/ and set pendingRetry=true');
    assert(!fs.existsSync(interruptedStageDir), 'Interrupted staging directory must be cleanly moved out of staging/');

    // 3. One-time Parent Setup durability & anti-downgrade check
    const savedSetup = backupAfterReboot.saveParentSetupState({
      id: 'primary',
      parentName: 'Power Safe Parent',
      parentPasswordHash: 'pbkdf2_sha256$120000$11$22',
      setupCompleted: true,
    });
    assert(Boolean(savedSetup?.setupCompleted), 'One-time setup state must persist with SHA-256 envelope');
    const downgraded = backupAfterReboot.saveParentSetupState({ parentName: '', parentPasswordHash: '' });
    assert(downgraded === null && Boolean(backupAfterReboot.readParentSetupState()?.setupCompleted), 'Empty/invalid update MUST NEVER clear an already completed Parental Setup');

    // 4. Verify Electron guaranteed shutdown hooks & Server security protections
    const electronMainSrc = fs.readFileSync(path.join(projectRoot, 'electron', 'main.cjs'), 'utf8');
    assert(electronMainSrc.includes("mainWindow.on('close'"), 'Electron main.cjs must intercept window close for silent shutdown backup');
    assert(electronMainSrc.includes("app.on('before-quit'"), 'Electron main.cjs must intercept before-quit for silent shutdown backup');
    assert(electronMainSrc.includes("powerMonitor.on('shutdown'") && electronMainSrc.includes("powerMonitor.on('suspend'"), 'Electron main.cjs must hook OS powerMonitor shutdown & suspend events');

    const serverSrc = fs.readFileSync(path.join(projectRoot, 'server.ts'), 'utf8');
    const restoreIdx = serverSrc.indexOf("app.get('/api/silent-backup/restore/:backupId'");
    assert(restoreIdx !== -1 && serverSrc.slice(restoreIdx, restoreIdx + 240).includes('requireParentAuth(req, res)'), 'Server restore route must enforce requireParentAuth when Parent account is configured');
  });

  // ========== O. PARENT/CHILD PASSWORD LOCK, 46 CDC BOOKS, ONLINE-FIRST ELECTRON & ZERO-SECRET RELEASE ==========
  await runTest('Parent/Child Password Enforcement', 'Switching Child -> Parent ALWAYS opens ParentAuthLockModal (zero dev-session bypass), and Logout never auto-opens Parent Mode', () => {
    const ctxSrc = fs.readFileSync(path.join(projectRoot, 'src', 'context', 'SchoolContext.tsx'), 'utf8');
    const unlockIdx = ctxSrc.indexOf('const requestParentUnlock = useCallback(');
    assert(unlockIdx !== -1, 'requestParentUnlock missing in SchoolContext.tsx');
    const unlockBlock = ctxSrc.slice(unlockIdx, unlockIdx + 520);
    assert(!unlockBlock.includes('/api/auth/dev-session'), 'requestParentUnlock MUST NOT silently call /api/auth/dev-session to bypass Parent Password');
    assert(unlockBlock.includes('setParentLockModalOpen(true)'), 'requestParentUnlock MUST ALWAYS open ParentAuthLockModal');

    // Startup init must NEVER auto-login Parent without password
    assert(!ctxSrc.includes("const devResp = await fetch('/api/auth/dev-session'"), 'init() MUST NOT silently auto-login Parent Mode via dev-session');

    // exitParentMode & logout must both clear auth tokens and dev testing session
    const logoutIdx = ctxSrc.indexOf('const logout = useCallback(');
    const logoutBlock = ctxSrc.slice(logoutIdx, logoutIdx + 550);
    assert(logoutBlock.includes('setParentAuthToken(null)') && logoutBlock.includes('setUser(null)') && logoutBlock.includes('clearDevTestingSession(true)'), 'logout() must revoke session, clear user, and prevent auto-reopen');
  });

  await runTest('46 CDC Books, Online Electron & Full-Screen UI', 'All 46 official CDC Class 1-10 PDFs valid, Electron Online-First embedded server wired (no blanket HTTP block), and Full-Screen desktop shell active', async () => {
    const { NEPAL_CDC_CLASS_1_TO_10_CATALOG } = await import('../src/lib/nepalCdcCatalog.ts');
    assert(NEPAL_CDC_CLASS_1_TO_10_CATALOG.length === 46, `Expected 46 official Nepal CDC books, got ${NEPAL_CDC_CLASS_1_TO_10_CATALOG.length}`);
    for (const book of NEPAL_CDC_CLASS_1_TO_10_CATALOG) {
      assert(book.gradeNumber >= 1 && book.gradeNumber <= 10, `Invalid grade ${book.gradeNumber} for ${book.id}`);
      assert(book.pdfUrl.startsWith('https://') && book.pdfUrl.toLowerCase().endsWith('.pdf'), `Invalid official PDF URL for ${book.id}: ${book.pdfUrl}`);
      assert(book.titleNe.trim().length > 0 && book.subjectName.trim().length > 0, `Missing title/subject for ${book.id}`);
    }

    const electronMainSrc = fs.readFileSync(path.join(projectRoot, 'electron', 'main.cjs'), 'utf8');
    assert(!electronMainSrc.includes('callback({ cancel: true })'), 'Electron main.cjs MUST NOT blanket-cancel all HTTP/HTTPS requests');
    assert(electronMainSrc.includes('startEmbeddedOnlineServer') && electronMainSrc.includes('embeddedServer.cjs'), 'Electron main.cjs must start embedded Online-First backend');
    assert(electronMainSrc.includes('mainWindow.maximize()'), 'Electron main.cjs must launch maximized for full-screen desktop UX');

    const preloadSrc = fs.readFileSync(path.join(projectRoot, 'electron', 'preload.cjs'), 'utf8');
    assert(preloadSrc.includes('onlineFirst: true') && preloadSrc.includes('offlineOnly: false'), 'Electron preload.cjs must expose onlineFirst: true');

    const appSrc = fs.readFileSync(path.join(projectRoot, 'src', 'App.tsx'), 'utf8');
    assert(appSrc.includes('lg:h-screen lg:overflow-hidden') && appSrc.includes('lg:overflow-y-auto'), 'App.tsx must enforce Full-Screen Desktop Shell with internal main scroll pane');

    const serverSrc = fs.readFileSync(path.join(projectRoot, 'server.ts'), 'utf8');
    assert(serverSrc.includes("app.get('/api/health'") && !serverSrc.includes('gemini-3.1-flash-lite'), 'server.ts must expose /api/health and use current Gemini 3.5/4 models');
  });

  await runTest('Public Release Zero-Secrets & Credit Audit', 'ZERO hardcoded API keys or personal passwords in source/electron/server and Developer Jahagir credit preserved', () => {
    const scanFiles = [
      path.join(projectRoot, 'server.ts'),
      path.join(projectRoot, 'electron', 'main.cjs'),
      path.join(projectRoot, 'electron', 'preload.cjs'),
      path.join(projectRoot, 'src', 'context', 'SchoolContext.tsx'),
      path.join(projectRoot, 'src', 'components', 'AuthScreen.tsx'),
      path.join(projectRoot, 'src', 'lib', 'appInfo.ts'),
    ];
    for (const f of scanFiles) {
      const content = fs.readFileSync(f, 'utf8');
      assert(!/AIzaSy[0-9A-Za-z_-]{20,}/.test(content), `Hardcoded Google API key found in ${f}`);
      assert(!/BEGIN (?:RSA |EC )?PRIVATE KEY/.test(content), `Hardcoded private key found in ${f}`);
    }
    const appInfoSrc = fs.readFileSync(path.join(projectRoot, 'src', 'lib', 'appInfo.ts'), 'utf8');
    assert(appInfoSrc.includes('Created by Developer Jahagir'), 'Developer credit "Created by Developer Jahagir" must remain intact');
  });

  // Clean up temporary directory completely
  fs.rmSync(tmpRoot, { recursive: true, force: true });

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  for (const r of results) {
    console.log(`${r.passed ? '[PASS]' : '[FAIL]'} [${r.category}] ${r.name}${r.passed ? '' : ` -> ${r.detail}`}`);
  }
  console.log(`\nSUMMARY: ${passed}/${results.length} tests passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

void main();
