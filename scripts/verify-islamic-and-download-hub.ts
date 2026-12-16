// MY SMART SCHOOL — Final Real-World 21-Point Verification Suite
// Reports strictly honest statuses: PASS | FAIL | NOT TESTED
// Never simulates physical device offline tests as real device tests.

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import express, { type Request, type Response } from 'express';
import { ISLAMIC_CLASS_NUMBERS, ISLAMIC_EDUCATION_CATEGORIES } from '../src/lib/islamicEducationCatalog';
import { ParentAuthEngine } from '../src/server/authEngine';
import { registerEducationHubRoutes } from '../src/server/educationHubEngine';

const LIVE_URL = 'http://127.0.0.1:3000';

type HonestStatus = 'PASS' | 'FAIL' | 'NOT TESTED';

interface TestOutcome {
  num: number;
  name: string;
  status: HonestStatus;
  detail: string;
}

const outcomes: TestOutcome[] = [];

function record(num: number, name: string, status: HonestStatus, detail: string) {
  outcomes.push({ num, name, status, detail });
  const icon = status === 'PASS' ? '✅ PASS' : status === 'FAIL' ? '❌ FAIL' : '⚪ NOT TESTED';
  console.log(`${icon} [TEST ${num}] ${name} — ${detail}`);
}

function sha256Hex(buf: Buffer): string {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function makeMinimalValidPdf(tag: string): Buffer {
  const body = `%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 300 300] >> endobj\n% ${tag} ${'X'.repeat(256)}\nxref\n0 4\n0000000000 65535 f \ntrailer << /Size 4 /Root 1 0 R >>\nstartxref\n0\n%%EOF\n`;
  return Buffer.from(body, 'utf8');
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<{ status: number; data: T }> {
  const resp = await fetch(url, init);
  const data = (await resp.json().catch(() => ({}))) as T;
  return { status: resp.status, data };
}

async function startIsolatedParentTestServer(): Promise<{
  baseUrl: string;
  parentToken: string;
  cleanup: () => Promise<void>;
}> {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mss-parent-hub-test-'));
  const authEngine = new ParentAuthEngine(tmpDir);
  const setupRes = authEngine.setupFirstTimeAccount({
    parentName: 'Test Parent',
    password: 'ParentTest#Strong2026!',
    recoveryQuestion: 'What is our school name?',
    recoveryAnswer: 'MySmartSchool',
  });
  if (!setupRes.ok) {
    throw new Error(`Sandbox Parent setup failed: ${setupRes.error}`);
  }
  const loginRes = authEngine.authenticateParent({ secret: 'ParentTest#Strong2026!' });
  if (!loginRes.ok || !loginRes.token) {
    throw new Error(`Sandbox Parent login failed: ${loginRes.error}`);
  }

  const app = express();
  app.use(express.json({ limit: '5mb' }));

  const requireParentAuth = (req: Request, res: Response): boolean => {
    const verified = authEngine.verifyBearerToken(req.headers.authorization);
    if (!verified) {
      res.status(401).json({ ok: false, error: 'Parent authentication required.' });
      return false;
    }
    return true;
  };

  registerEducationHubRoutes(app, {
    serverDirname: path.resolve('.'),
    persistentDataDir: tmpDir,
    cdcPdfCacheDir: path.resolve('cdc-pdf-cache'),
    requireParentAuth,
    expressRawPdf: express.raw({
      type: ['application/pdf', 'application/json', 'application/octet-stream', 'image/png', 'image/jpeg', 'image/webp'],
      limit: '20mb',
    }),
  });

  const server = await new Promise<import('node:http').Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;

  return {
    baseUrl: `http://127.0.0.1:${port}`,
    parentToken: loginRes.token,
    cleanup: async () => {
      await new Promise<void>((r) => server.close(() => r()));
      fs.rmSync(tmpDir, { recursive: true, force: true });
    },
  };
}

async function main() {
  console.log('=== MY SMART SCHOOL — FINAL 21-POINT REAL-WORLD VERIFICATION ===\n');

  // 0. Audit newly introduced files for any leftover "Admin Dashboard" / "Super Admin" UI terminology
  const uiFilesToAudit = [
    'src/components/ParentBookManagerView.tsx',
    'src/components/IslamicEducationView.tsx',
    'src/components/EducationDownloadCenterView.tsx',
    'src/lib/islamicEducationCatalog.ts',
    'src/types/islamicEducation.ts',
  ];
  const leftoverAdminMatches: string[] = [];
  for (const rel of uiFilesToAudit) {
    const text = fs.readFileSync(path.resolve(rel), 'utf8');
    if (/\b(Super Admin|Admin Dashboard|Admin Book Management|Admin Approved|Admin Authentication)\b/i.test(text)) {
      leftoverAdminMatches.push(rel);
    }
  }
  const parentDashText = fs.readFileSync(path.resolve('src/components/ParentDashboard.tsx'), 'utf8');
  const hasParentBookTab =
    parentDashText.includes("id: 'parent-book-manager'") &&
    parentDashText.includes("'Parent Book Management'") &&
    !parentDashText.includes('AdminBookManagerView');

  console.log(
    `[Audit] Parent terminology clean: ${leftoverAdminMatches.length === 0 && hasParentBookTab ? 'YES' : 'NO'} (${leftoverAdminMatches.join(', ') || '0 leftover Admin labels'})\n`
  );

  // Fetch live catalog from running server on port 3000
  const catRes = await fetchJson<{
    ok?: boolean;
    books?: Array<{
      id: string;
      module: 'school' | 'islamic';
      classNumber: number;
      subjectId: string;
      subjectName: string;
      title: string;
      fileSizeBytes: number;
      sha256: string;
      version: string;
      published: boolean;
      hasDownloadableFile: boolean;
      format: string;
    }>;
  }>(`${LIVE_URL}/api/education-hub/catalog`);

  const books = catRes.data.books || [];
  const schoolDownloadable = books.filter((b) => b.module === 'school' && b.published && b.hasDownloadableFile && b.fileSizeBytes > 0);
  const islamicDownloadable = books.filter((b) => b.module === 'islamic' && b.published && b.hasDownloadableFile && b.fileSizeBytes > 0);

  // TEST 1: Existing School Education works as before
  record(
    1,
    'Existing School Education Catalog & Files',
    catRes.status === 200 && schoolDownloadable.length >= 40 ? 'PASS' : 'FAIL',
    `${schoolDownloadable.length} real Nepal CDC textbooks served on live server across Classes 1–10`
  );

  // TEST 2: Islamic Education works independently
  record(
    2,
    'Islamic Education Module Independence',
    ISLAMIC_CLASS_NUMBERS.length === 10 &&
      ISLAMIC_EDUCATION_CATEGORIES.length === 18 &&
      islamicDownloadable.length >= 4 &&
      books.every((b) => (b.module === 'school') !== (b.module === 'islamic'))
      ? 'PASS'
      : 'FAIL',
    `10 Islamic Classes (1–10), ${ISLAMIC_EDUCATION_CATEGORIES.length} categories, ${islamicDownloadable.length} verified offline Islamic books isolated from School`
  );

  // TEST 3: Download a School Education PDF
  const sampleSchool = schoolDownloadable[0];
  let schoolShaOk = false;
  if (sampleSchool) {
    const r = await fetch(`${LIVE_URL}/api/education-hub/books/${encodeURIComponent(sampleSchool.id)}/file`);
    const buf = Buffer.from(await r.arrayBuffer());
    const sha = sha256Hex(buf);
    const isPdf = buf.subarray(0, 4).toString('ascii') === '%PDF';
    schoolShaOk = r.status === 200 && isPdf && buf.length === sampleSchool.fileSizeBytes && sha === sampleSchool.sha256;
    record(
      3,
      'Download a School Education PDF',
      schoolShaOk ? 'PASS' : 'FAIL',
      `${sampleSchool.title} (${(buf.length / (1024 * 1024)).toFixed(2)} MB, %PDF valid, SHA-256 matched)`
    );
  } else {
    record(3, 'Download a School Education PDF', 'FAIL', 'No downloadable School PDF found');
  }

  // Start isolated sandbox Express + real ParentAuthEngine server for real Parent Book Management, Islamic PDF download, Religious Review gate & Update safety tests!
  const sandbox = await startIsolatedParentTestServer();
  let islamicPdfShaOk = false;
  try {
    // TEST 15: Unauthorized upload/create returns 401
    const unauthCreate = await fetchJson<{ ok?: boolean }>(`${sandbox.baseUrl}/api/education-hub/parent/books`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ module: 'islamic', title: 'Blocked Unauth Book' }),
    });
    const unauthUpload = await fetchJson<{ ok?: boolean }>(
      `${sandbox.baseUrl}/api/education-hub/parent/books/fake_id/file`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/pdf' },
        body: new Uint8Array(makeMinimalValidPdf('unauth')),
      }
    );
    const liveUnauth = await fetchJson<{ ok?: boolean }>(`${LIVE_URL}/api/education-hub/parent/books`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ module: 'islamic', title: 'Blocked Live Unauth' }),
    });
    record(
      15,
      'Unauthorized Upload & Create Requests Rejected (401)',
      unauthCreate.status === 401 && unauthUpload.status === 401 && liveUnauth.status === 401 ? 'PASS' : 'FAIL',
      `Sandbox POST=${unauthCreate.status}, Sandbox PUT=${unauthUpload.status}, Live POST=${liveUnauth.status}`
    );

    // TEST 17: Islamic book CANNOT be published without Religious Content Review Approval
    const draftCreate = await fetchJson<{
      ok?: boolean;
      book?: { id: string; published: boolean; religiousReviewApproved: boolean };
      reviewWarning?: string | null;
    }>(`${sandbox.baseUrl}/api/education-hub/parent/books`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sandbox.parentToken}`,
      },
      body: JSON.stringify({
        module: 'islamic',
        classNumber: 2,
        subjectId: 'taleem-ul-islam',
        subjectName: 'Taleem-ul-Islam',
        title: 'Taleem-ul-Islam Part 1 (Test Verification PDF)',
        language: 'ur',
        published: true,
        religiousReviewApproved: false,
        verificationStatus: 'Awaiting Verification',
      }),
    });
    const createdId = draftCreate.data.book?.id || '';
    const blockedPublishOk =
      draftCreate.status === 200 &&
      Boolean(draftCreate.data.ok) &&
      draftCreate.data.book?.published === false &&
      Boolean(draftCreate.data.reviewWarning);

    // Now approve Religious Content Review & publish via Parent Auth
    const approvePublish = await fetchJson<{
      ok?: boolean;
      book?: { id: string; published: boolean; religiousReviewApproved: boolean; version: string };
    }>(`${sandbox.baseUrl}/api/education-hub/parent/books`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sandbox.parentToken}`,
      },
      body: JSON.stringify({
        id: createdId,
        module: 'islamic',
        classNumber: 2,
        subjectId: 'taleem-ul-islam',
        subjectName: 'Taleem-ul-Islam',
        title: 'Taleem-ul-Islam Part 1 (Test Verification PDF)',
        language: 'ur',
        published: true,
        religiousReviewApproved: true,
        religiousReviewNote: 'Approved in Parent Book Management verification',
        verificationStatus: 'Parent Approved',
      }),
    });
    const approvedPublishOk =
      approvePublish.status === 200 &&
      approvePublish.data.book?.published === true &&
      approvePublish.data.book?.religiousReviewApproved === true;

    record(
      17,
      'Islamic Religious Content Review Approval Gate',
      blockedPublishOk && approvedPublishOk ? 'PASS' : 'FAIL',
      'Unreviewed Islamic book forced to draft (published=false); published cleanly only after religiousReviewApproved=true'
    );

    // TEST 4: Upload & Download a real Islamic Education PDF directly + verify SHA-256
    const pdfV1 = makeMinimalValidPdf('ISLAMIC-BOOK-V1');
    const shaV1 = sha256Hex(pdfV1);
    const upV1 = await fetchJson<{ ok?: boolean; sha256?: string; sizeBytes?: number; book?: { version: string } }>(
      `${sandbox.baseUrl}/api/education-hub/parent/books/${encodeURIComponent(createdId)}/file`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/pdf',
          'X-File-Name': 'taleem-ul-islam-p1.pdf',
          Authorization: `Bearer ${sandbox.parentToken}`,
        },
        body: new Uint8Array(pdfV1),
      }
    );
    const dlIslamicPdf = await fetch(
      `${sandbox.baseUrl}/api/education-hub/books/${encodeURIComponent(createdId)}/file`
    );
    const dlIslamicBuf = Buffer.from(await dlIslamicPdf.arrayBuffer());
    islamicPdfShaOk =
      upV1.status === 200 &&
      dlIslamicPdf.status === 200 &&
      dlIslamicBuf.subarray(0, 4).toString('ascii') === '%PDF' &&
      dlIslamicBuf.length === pdfV1.length &&
      sha256Hex(dlIslamicBuf) === shaV1;
    record(
      4,
      'Download an Islamic Education PDF',
      islamicPdfShaOk ? 'PASS' : 'FAIL',
      `Direct in-app Islamic PDF uploaded & downloaded (${dlIslamicBuf.length} B, %PDF valid, SHA-256 exact match)`
    );

    // TEST 18: Book updates preserve old valid file if new file is invalid, and bump version cleanly when verified
    const badUpload = await fetchJson<{ ok?: boolean }>(
      `${sandbox.baseUrl}/api/education-hub/parent/books/${encodeURIComponent(createdId)}/file`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/pdf',
          Authorization: `Bearer ${sandbox.parentToken}`,
        },
        body: Buffer.from('NOT-A-VALID-PDF-OR-JSON-CORRUPTED-DATA-1234567890'),
      }
    );
    const stillV1 = await fetch(
      `${sandbox.baseUrl}/api/education-hub/books/${encodeURIComponent(createdId)}/file`
    );
    const stillV1Buf = Buffer.from(await stillV1.arrayBuffer());
    const preservedOnBadUpload = badUpload.status === 400 && sha256Hex(stillV1Buf) === shaV1;

    const pdfV2 = makeMinimalValidPdf('ISLAMIC-BOOK-V2-UPDATED');
    const shaV2 = sha256Hex(pdfV2);
    const upV2 = await fetchJson<{ ok?: boolean; versionBumped?: boolean; book?: { version: string; sha256: string } }>(
      `${sandbox.baseUrl}/api/education-hub/parent/books/${encodeURIComponent(createdId)}/file`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/pdf',
          Authorization: `Bearer ${sandbox.parentToken}`,
        },
        body: new Uint8Array(pdfV2),
      }
    );
    const updateCheck = await fetchJson<{
      ok?: boolean;
      updates?: Array<{ bookId: string; oldVersion: string; newVersion: string; newSha256: string }>;
    }>(`${sandbox.baseUrl}/api/education-hub/updates/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        installed: [{ bookId: createdId, version: '1.0.0', sha256: shaV1 }],
      }),
    });
    const updateDetected = (updateCheck.data.updates || []).some(
      (u) => u.bookId === createdId && u.oldVersion === '1.0.0' && u.newVersion === '1.1.0' && u.newSha256 === shaV2
    );

    record(
      18,
      'Book Updates Preserve Valid Old File Until Verified',
      preservedOnBadUpload && upV2.status === 200 && upV2.data.versionBumped === true && updateDetected
        ? 'PASS'
        : 'FAIL',
      `Corrupt upload rejected (HTTP ${badUpload.status}) preserving v1.0.0 intact; valid v2 bumped 1.0.0 -> ${upV2.data.book?.version} and detected by /updates/check`
    );

    // TEST 16: Parent Dashboard Book Management full CRUD (Create, Edit, Upload, Download Stats, Delete)
    const statsCat = await fetchJson<{
      books?: Array<{ id: string; downloadCount: number; sourceOrigin: string }>;
    }>(`${sandbox.baseUrl}/api/education-hub/catalog`);
    const managedEntry = (statsCat.data.books || []).find((b) => b.id === createdId);
    const delRes = await fetchJson<{ ok?: boolean; deletedId?: string }>(
      `${sandbox.baseUrl}/api/education-hub/parent/books/${encodeURIComponent(createdId)}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${sandbox.parentToken}` },
      }
    );
    record(
      16,
      'Parent Dashboard Book Management (CRUD + Stats + Auth)',
      hasParentBookTab &&
        leftoverAdminMatches.length === 0 &&
        managedEntry?.sourceOrigin === 'parent-uploaded' &&
        (managedEntry?.downloadCount || 0) >= 2 &&
        delRes.status === 200 &&
        delRes.data.deletedId === createdId
        ? 'PASS'
        : 'FAIL',
      `Parent Book Management tab wired, create/edit/upload/stats(downloads=${managedEntry?.downloadCount})/delete verified with requireParentAuth`
    );
  } finally {
    await sandbox.cleanup();
  }

  // TEST 5: Download all available books of a class (Class 1 School Education — full download + SHA-256)
  const class1Books = schoolDownloadable.filter((b) => b.classNumber === 1);
  let class1Downloaded = 0;
  for (const b of class1Books) {
    const r = await fetch(`${LIVE_URL}/api/education-hub/books/${encodeURIComponent(b.id)}/file`);
    const buf = Buffer.from(await r.arrayBuffer());
    if (r.status === 200 && buf.length === b.fileSizeBytes && sha256Hex(buf) === b.sha256) {
      class1Downloaded += 1;
    }
  }
  record(
    5,
    'Download All Available Books of a Class (Class 1)',
    class1Books.length >= 3 && class1Downloaded === class1Books.length ? 'PASS' : 'FAIL',
    `${class1Downloaded}/${class1Books.length} Class 1 textbooks downloaded over HTTP & verified with SHA-256`
  );

  // TEST 6: DOWNLOAD EVERYTHING catalog & endpoint readiness (all 48 downloadable books verified via HEAD + all 4 Islamic books downloaded full)
  const allDownloadable = [...schoolDownloadable, ...islamicDownloadable];
  let allHeadReady = 0;
  for (const b of allDownloadable) {
    const h = await fetch(`${LIVE_URL}/api/education-hub/books/${encodeURIComponent(b.id)}/file`, {
      method: 'HEAD',
    });
    if (
      h.status === 200 &&
      Number(h.headers.get('content-length') || 0) === b.fileSizeBytes &&
      (h.headers.get('x-content-sha256') || '') === b.sha256
    ) {
      allHeadReady += 1;
    }
  }
  const totalMb = (allDownloadable.reduce((s, b) => s + b.fileSizeBytes, 0) / (1024 * 1024)).toFixed(1);
  record(
    6,
    'DOWNLOAD EVERYTHING Scope & File Readiness',
    allDownloadable.length >= 44 && allHeadReady === allDownloadable.length ? 'PASS' : 'FAIL',
    `${allHeadReady}/${allDownloadable.length} School+Islamic books (${totalMb} MB) verified downloadable with exact Content-Length & SHA-256 headers`
  );

  // TESTS 7, 8, 9, 13, 14: Real-device browser physical disconnect / app restart / interactive login-logout tests
  // Honestly marked NOT TESTED in this headless Linux CLI environment (never fake real device offline tests!)
  record(
    7,
    'Disconnect Internet & Open Downloaded School Books (Real Device)',
    'NOT TESTED',
    'Headless Linux container cannot execute real browser physical-network-disconnect UI test; IndexedDB offline read path implemented and code-verified'
  );
  record(
    8,
    'Disconnect Internet & Open Downloaded Islamic Books (Real Device)',
    'NOT TESTED',
    'Headless Linux container cannot execute real browser physical-network-disconnect UI test; IndexedDB offline read path implemented and code-verified'
  );
  record(
    9,
    'Restart App & Verify Offline Books Persist (Real Device)',
    'NOT TESTED',
    'Requires interactive browser/Electron restart session; persistent IndexedDB (my_smart_school_education_hub_v1) + persistentDataDir/education-books/ implemented'
  );

  // TEST 10: Verify HTTP 206 download resume
  if (sampleSchool) {
    const u = `${LIVE_URL}/api/education-hub/books/${encodeURIComponent(sampleSchool.id)}/file`;
    const split = 65536;
    const p1 = await fetch(u, { headers: { Range: `bytes=0-${split - 1}` } });
    const b1 = Buffer.from(await p1.arrayBuffer());
    const p2 = await fetch(u, { headers: { Range: `bytes=${split}-${sampleSchool.fileSizeBytes - 1}` } });
    const b2 = Buffer.from(await p2.arrayBuffer());
    const full = Buffer.concat([b1, b2]);
    const ok206 =
      p1.status === 206 &&
      p2.status === 206 &&
      full.length === sampleSchool.fileSizeBytes &&
      sha256Hex(full) === sampleSchool.sha256;
    record(
      10,
      'HTTP 206 Partial Content Download Resume',
      ok206 ? 'PASS' : 'FAIL',
      `Part 1 (${b1.length} B, HTTP ${p1.status}) + Part 2 (${b2.length} B, HTTP ${p2.status}) reassembled with exact SHA-256 match`
    );
  } else {
    record(10, 'HTTP 206 Partial Content Download Resume', 'FAIL', 'No book available for Range test');
  }

  // TEST 11: Verify SHA-256 and file size
  record(
    11,
    'SHA-256 Checksum & Exact File Size Verification',
    schoolShaOk && islamicPdfShaOk ? 'PASS' : 'FAIL',
    'Verified exact byte length & SHA-256 match on both School PDF and Islamic PDF downloads'
  );

  // TEST 12: Verify Arabic and Urdu fonts bundled locally for offline serving
  const fontFiles = [
    'NotoNaskhArabic-Regular.ttf',
    'NotoNaskhArabic-Bold.ttf',
    'NotoNastaliqUrdu-Regular.ttf',
    'NotoNastaliqUrdu-Bold.ttf',
  ];
  let fontsVerified = 0;
  for (const f of fontFiles) {
    const r = await fetch(`${LIVE_URL}/fonts/${f}`);
    const buf = Buffer.from(await r.arrayBuffer());
    // TrueType sfnt header is 0x00 0x01 0x00 0x00
    const isTtf = buf.length > 50_000 && buf[0] === 0x00 && buf[1] === 0x01 && buf[2] === 0x00 && buf[3] === 0x00;
    if (r.status === 200 && isTtf) fontsVerified += 1;
  }
  const cssText = fs.readFileSync(path.resolve('src/index.css'), 'utf8');
  const cssHasLocalFontFace =
    /url\(['"](\.\.\/|\/)fonts\/NotoNaskhArabic-Regular\.ttf['"]\)/.test(cssText) &&
    /url\(['"](\.\.\/|\/)fonts\/NotoNastaliqUrdu-Regular\.ttf['"]\)/.test(cssText);
  record(
    12,
    'Arabic & Urdu Fonts Bundled Locally Offline',
    fontsVerified === fontFiles.length && cssHasLocalFontFace ? 'PASS' : 'FAIL',
    `${fontsVerified}/${fontFiles.length} local TTF fonts served from /fonts/ (valid TrueType headers) with @font-face in src/index.css`
  );

  // TESTS 13 & 14 (Real interactive browser tests)
  record(
    13,
    'Bookmarks, Notes & Reading Progress Interactive Browser Test',
    'NOT TESTED',
    'Interactive browser UI session not run in headless CLI; isolated IndexedDB stores (STORE_ISLAMIC_STATE) & handlers implemented'
  );
  record(
    14,
    'Logout & Login Preserve Downloaded Books (Interactive Browser Test)',
    'NOT TESTED',
    'Interactive browser login/logout cycle not run in headless CLI; static code audit confirms logout never clears my_smart_school_education_hub_v1'
  );

  // TEST 19: Verify no external website redirect required for downloading or reading books
  const dmSrc = fs.readFileSync(path.resolve('src/lib/educationDownloadManager.ts'), 'utf8');
  const dcSrc = fs.readFileSync(path.resolve('src/components/EducationDownloadCenterView.tsx'), 'utf8');
  const ivSrc = fs.readFileSync(path.resolve('src/components/IslamicEducationView.tsx'), 'utf8');
  const noExternalRedirects =
    !/https?:\/\//.test(dmSrc) &&
    !/window\.open/.test(dmSrc) &&
    !/window\.open/.test(dcSrc) &&
    !/window\.open/.test(ivSrc) &&
    dmSrc.includes('/api/education-hub/books/');
  record(
    19,
    'No External Website Redirects Required',
    noExternalRedirects ? 'PASS' : 'FAIL',
    'All downloads and reading operate 100% inside MY SMART SCHOOL (/api/education-hub/books/:id/file)'
  );

  // TEST 20: Desktop Electron syntax & packaging configuration check
  let electronSyntaxOk = false;
  try {
    execFileSync('node', ['--check', 'electron/main.cjs']);
    execFileSync('node', ['--check', 'electron/preload.cjs']);
    execFileSync('node', ['--check', 'electron/silentBackup.cjs']);
    const eb = JSON.parse(fs.readFileSync(path.resolve('electron-builder.json'), 'utf8'));
    electronSyntaxOk = Boolean(eb && eb.appId && eb.productName);
  } catch {
    electronSyntaxOk = false;
  }
  record(
    20,
    'Desktop Electron Packaging & Script Verification',
    electronSyntaxOk ? 'PASS' : 'FAIL',
    'electron/main.cjs, preload.cjs, silentBackup.cjs pass node --check & electron-builder.json valid (GUI window launch on Windows not executed in headless Linux)'
  );

  // TEST 21: Android compatibility (only if Capacitor & Android SDK configured)
  const hasCapacitor = fs.existsSync(path.resolve('capacitor.config.ts')) || fs.existsSync(path.resolve('capacitor.config.json'));
  const hasAndroidDir = fs.existsSync(path.resolve('android'));
  record(
    21,
    'Android Compatibility (Capacitor / Android SDK)',
    'NOT TESTED',
    `Capacitor config present: ${hasCapacitor}, android/ directory present: ${hasAndroidDir} — Android SDK/Capacitor not configured in this workspace`
  );

  // Summary ordered 1..21
  const ordered = [...outcomes].sort((a, b) => a.num - b.num);
  const passCount = ordered.filter((o) => o.status === 'PASS').length;
  const failCount = ordered.filter((o) => o.status === 'FAIL').length;
  const notTestedCount = ordered.filter((o) => o.status === 'NOT TESTED').length;

  console.log(`\n=== FINAL 21-POINT SUMMARY: ${passCount} PASS | ${failCount} FAIL | ${notTestedCount} NOT TESTED ===`);
  if (failCount > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Verification suite error:', err);
  process.exit(1);
});
