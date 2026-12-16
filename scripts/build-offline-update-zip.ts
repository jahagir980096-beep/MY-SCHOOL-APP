#!/usr/bin/env npx tsx
/**
 * MY SMART SCHOOL — Compatible Offline Update ZIP Builder & End-to-End Verifier
 *
 * Builds ONLY the compatible Offline Update ZIP package (`MY-SMART-SCHOOL-Offline-Update-v<version>.zip`)
 * for MY SMART SCHOOL's existing Offline Update Center:
 *  - NO Windows EXE Installer
 *  - NO Complete Source ZIP
 *  - Includes ONLY required built update runtime files + icons + update-manifest.json
 *  - Uses exact UpdateManifest format, per-file SHA-256 hashes, and pure standard Deflate ZIP
 *  - Verifies inspectZipUpdate, mandatory pre-update backup, interrupted-install rollback,
 *    successful upgrade (1.0.0 -> 1.0.1), and user-data preservation in an isolated sandbox!
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
import {
  APP_BRAND_NAME,
  buildZipBuffer,
  createUpdateEnginePaths,
  inspectZipUpdate,
  installZipUpdate,
  isProtectedUserDataRelativePath,
  sha256Buffer,
  type UpdateManifest,
} from '../src/server/updateEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

function walkFiles(baseDir: string, relPrefix = ''): Array<{ relPath: string; fullPath: string }> {
  const out: Array<{ relPath: string; fullPath: string }> = [];
  if (!fs.existsSync(baseDir)) return out;
  for (const ent of fs.readdirSync(baseDir, { withFileTypes: true })) {
    const rel = relPrefix ? `${relPrefix}/${ent.name}` : ent.name;
    const full = path.join(baseDir, ent.name);
    if (ent.isDirectory()) {
      out.push(...walkFiles(full, rel));
    } else if (ent.isFile()) {
      out.push({ relPath: rel, fullPath: full });
    }
  }
  return out;
}

function assert(cond: unknown, msg: string): void {
  if (!cond) {
    throw new Error(`VERIFICATION FAILED: ${msg}`);
  }
}

async function main() {
  const pkg = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8')) as {
    version?: string;
  };
  const version = pkg.version || '1.0.1';
  const outputDir = path.join(projectRoot, 'release');
  fs.mkdirSync(outputDir, { recursive: true });

  console.log('==============================================================');
  console.log(`  MY SMART SCHOOL — Offline Update ZIP Builder (v${version})`);
  console.log('==============================================================');

  // Step 1: Fresh production Vite build so dist/ contains the exact v1.0.1 bundle
  console.log('\n==> Step 1: Running production Vite build...');
  const viteBuild = spawnSync('npx', ['vite', 'build'], {
    cwd: projectRoot,
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_OPTIONS: '--max-old-space-size=2048',
    },
  });
  if (viteBuild.status !== 0) {
    throw new Error(`Vite production build failed with code ${viteBuild.status}`);
  }

  // Step 2: Collect ONLY required update runtime files (never user data, never node_modules, never source)
  console.log('\n==> Step 2: Collecting verified update files & computing SHA-256 checksums...');
  const distDir = path.join(projectRoot, 'dist');
  const distEntries = walkFiles(distDir);

  const zipFiles: Array<{ name: string; content: Buffer | string; deflate: boolean }> = [];
  const manifestFilesMap: Record<string, string> = {};

  const compactLogoPath = path.join(projectRoot, 'public', 'pwa-512x512.png');
  const compactLogoBuffer = fs.existsSync(compactLogoPath) ? fs.readFileSync(compactLogoPath) : null;

  for (const item of distEntries) {
    const relNormalized = item.relPath.replace(/\\/g, '/');
    // Keep Typing Master keyboard chart (IMG_1898_1847039a.jpeg, 134 KB) missing from older EXE builds;
    // skip heavy unchanged Grade 1 raw PNG attachments, unbundled src/ duplicates, unchanged cover JPGs, and sourcemaps.
    if (
      relNormalized.startsWith('assets/aistudio/') &&
      relNormalized !== 'assets/aistudio/IMG_1898_1847039a.jpeg'
    ) {
      continue;
    }
    if (relNormalized.startsWith('src/')) continue;
    if (relNormalized.startsWith('assets/') && relNormalized.endsWith('.jpg')) continue;
    if (relNormalized.endsWith('.map')) continue;
    // Skip redundant icon duplicates already included under public/ or dist/pwa-512x512.png
    if (relNormalized === 'pwa-maskable-512x512.png' || relNormalized === 'icon.ico') continue;
    // Skip any accidentally present protected user-data segment
    const zipRelPath = `dist/${relNormalized}`;
    if (isProtectedUserDataRelativePath(zipRelPath)) {
      throw new Error(`Refusing to package protected path: ${zipRelPath}`);
    }

    // Use crisp 512x512 logo PNG (~373 KB) instead of 1.73 MB raw 1254x1254 PNG so ZIP stays < 6.8 MB
    const content =
      relNormalized === 'my-smart-school-logo.png' && compactLogoBuffer
        ? compactLogoBuffer
        : fs.readFileSync(item.fullPath);
    // Security check: ensure zero hardcoded API keys in JS/HTML bundles
    if (/\.(js|mjs|html|css|json)$/i.test(zipRelPath)) {
      const txt = content.toString('utf8');
      if (/AIzaSy[0-9A-Za-z_-]{20,}/.test(txt)) {
        throw new Error(`SECURITY BLOCK: API key pattern found in ${zipRelPath}`);
      }
    }

    manifestFilesMap[zipRelPath] = sha256Buffer(content);
    zipFiles.push({ name: zipRelPath, content, deflate: true });
  }

  // Include crisp updated Electron desktop/app icon assets in public/ for automatic icon pickup
  const iconAssets = [
    'public/pwa-512x512.png',
    'public/pwa-192x192.png',
    'public/icon.ico',
  ];
  for (const iconRel of iconAssets) {
    const full = path.join(projectRoot, iconRel);
    if (!fs.existsSync(full)) {
      throw new Error(`Missing required icon asset: ${iconRel}`);
    }
    const content = fs.readFileSync(full);
    manifestFilesMap[iconRel] = sha256Buffer(content);
    zipFiles.push({ name: iconRel, content, deflate: true });
  }

  // Verify core updated assets & all index.html script/style/worker references are present in ZIP
  assert(Boolean(manifestFilesMap['dist/index.html']), 'dist/index.html must be in update ZIP');
  assert(Boolean(manifestFilesMap['dist/my-smart-school-logo.png']), 'dist/my-smart-school-logo.png must be in update ZIP');
  assert(Boolean(manifestFilesMap['public/icon.ico']), 'public/icon.ico must be in update ZIP');
  assert(
    Boolean(manifestFilesMap['dist/assets/aistudio/IMG_1898_1847039a.jpeg']),
    'Typing Master keyboard photo IMG_1898_1847039a.jpeg must be in update ZIP'
  );
  const indexHtmlContent = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
  const htmlAssetMatches = indexHtmlContent.match(/\.\/assets\/[A-Za-z0-9_.\-]+\.(?:js|mjs|css)/g) || [];
  for (const assetRef of htmlAssetMatches) {
    const zipKey = `dist/${assetRef.replace(/^\.\//, '')}`;
    assert(Boolean(manifestFilesMap[zipKey]), `Missing index.html referenced asset in ZIP: ${zipKey}`);
  }

  const manifest: UpdateManifest = {
    appName: APP_BRAND_NAME,
    version,
    minVersion: '1.0.0',
    releaseDate: new Date().toISOString().slice(0, 10),
    schemaVersion: 1,
    releaseNotes: [
      'Fixed Voice Engine: eliminated "Online Google Voice server is not configured or unreachable" error with seamless zero-error local offline voice fallback.',
      'Expanded Islamic Education Library to 23 verified offline-bundled books covering all 18 Islamic categories across Classes 1–10 with Arabic/Urdu RTL, English, Nepali Devanagari translations, and quizzes.',
      'Completed full English <-> Nepali language switching across Voice Controls, Islamic Education, Download Center, Dictionary, Homework, Computer Subject, Offline Reader, Setup Guide, and Parent Dashboard.',
      'Redesigned Dictionary into a fixed full-page Book Page view showing many A, B, C... words grouped together in 3 columns with A–Z / क–ह / اردو quick page jump and Previous / Next Page turning.',
      'Protected downloaded Nepali & Nepal CDC books across app updates and older EXE restarts with canonical ID mirroring, disk-cache auto-detection, zero-internet Disk Restore, and automatic Silent Backup recovery.',
      'Automatic startup registration of locally cached Nepal CDC textbooks (Classes 1–10) so Nepali, Math, English, Serofero, Science & Social books appear already installed immediately with zero repeated downloading.',
      'Fixed Offline Update ZIP packaging: optimized package under 7 MB for reliable 1-click install on all older EXE versions, fixed relative font/image paths, included Typing Master chart, and prevented stale index.html caching.',
    ],
    files: manifestFilesMap,
  };

  // Put update-manifest.json at root of the ZIP (exact required filename)
  const allEntries = [
    {
      name: 'update-manifest.json',
      content: Buffer.from(JSON.stringify(manifest, null, 2), 'utf8'),
      deflate: true,
    },
    ...zipFiles,
  ];

  console.log(`==> Step 3: Building standard Deflate Offline Update ZIP (${allEntries.length} files)...`);
  const zipBuffer = buildZipBuffer(allEntries);
  const zipSha256 = sha256Buffer(zipBuffer);
  // Ensure Base64 JSON upload fits comfortably under existing v1.0.0 EXE's 12 MB JSON body limit!
  assert(
    zipBuffer.length < 8.5 * 1024 * 1024,
    `Offline Update ZIP must stay under 8.5 MB for v1.0.0 EXE compatibility, got ${(zipBuffer.length / 1048576).toFixed(2)} MB`
  );

  const zipFileName = `MY-SMART-SCHOOL-Offline-Update-v${version}.zip`;
  const zipOutPath = path.join(outputDir, zipFileName);
  const tmpPath = `${zipOutPath}.tmp-${Date.now()}`;
  fs.writeFileSync(tmpPath, zipBuffer);
  fs.renameSync(tmpPath, zipOutPath);

  // Step 4: Deep Sandbox Compatibility Verification against MY SMART SCHOOL's real Offline Update Engine
  console.log('\n==> Step 4: Testing Offline Update ZIP against real Update Engine (Inspect + Backup + Rollback + Upgrade)...');
  const sandboxRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mss-update-zip-verify-'));
  try {
    const sandboxPaths = createUpdateEnginePaths({
      persistentDataDir: sandboxRoot,
    });

    // Seed simulated existing v1.0.0 user data & app file
    const userMarkerPath = path.join(sandboxPaths.persistentDataDir, 'student-progress-sentinel.json');
    const userMarkerData = JSON.stringify({ student: 'Aarav', books: 5, pdfs: 3, preserved: true });
    fs.writeFileSync(userMarkerPath, userMarkerData, 'utf8');
    fs.writeFileSync(path.join(sandboxPaths.appInstallDir, 'legacy-marker.txt'), 'v1.0.0-runtime', 'utf8');

    // 4a. Inspect with exact SHA-256
    const inspected = inspectZipUpdate(sandboxPaths, {
      fileName: zipFileName,
      zipBuffer,
      expectedSha256: zipSha256,
    });
    assert(inspected.valid, `inspectZipUpdate failed: ${inspected.error}`);
    assert(inspected.currentVersion === '1.0.0', `Expected currentVersion 1.0.0, got ${inspected.currentVersion}`);
    assert(inspected.newVersion === version, `Expected newVersion ${version}, got ${inspected.newVersion}`);
    assert(inspected.versionStatus === 'upgrade', `Expected upgrade status, got ${inspected.versionStatus}`);
    assert(inspected.checksumVerified === true, 'Per-file SHA-256 checksum verification must pass');
    console.log(`  [PASS] inspectZipUpdate: 1.0.0 -> ${version} (${inspected.filesPreview.length} verified files)`);

    // 4b. Wrong SHA-256 must be rejected
    const badShaCheck = inspectZipUpdate(sandboxPaths, {
      fileName: zipFileName,
      zipBuffer,
      expectedSha256: '0'.repeat(64),
    });
    assert(!badShaCheck.valid, 'Wrong SHA-256 must be rejected');
    console.log('  [PASS] Wrong SHA-256 strictly rejected');

    // 4c. Simulated Interrupted Installation -> Automatic Backup + Automatic Rollback
    const interrupted = installZipUpdate(sandboxPaths, {
      fileName: zipFileName,
      zipBuffer,
      expectedSha256: zipSha256,
      confirmed: true,
      databaseSnapshot: { students: [{ id: 's1' }], books: [{ id: 'b1' }], pdfs: [{ id: 'p1' }] },
      simulateInterruptAfterWrite: true,
    });
    assert(!interrupted.success && interrupted.rolledBack, 'Interrupted update must fail & auto-rollback');
    assert(interrupted.currentVersion === '1.0.0', `Must rollback to 1.0.0, got ${interrupted.currentVersion}`);
    assert(fs.readFileSync(userMarkerPath, 'utf8') === userMarkerData, 'User data must remain 100% intact after rollback');
    console.log(`  [PASS] Interrupted update auto-rolled back safely to v1.0.0 (backup: ${interrupted.backupId})`);

    // 4d. Full Real Upgrade Installation (1.0.0 -> 1.0.1)
    const installed = installZipUpdate(sandboxPaths, {
      fileName: zipFileName,
      zipBuffer,
      expectedSha256: zipSha256,
      confirmed: true,
      databaseSnapshot: { students: [{ id: 's1' }], books: [{ id: 'b1' }], pdfs: [{ id: 'p1' }] },
    });
    assert(installed.success && !installed.rolledBack, `Real upgrade failed: ${installed.error}`);
    assert(installed.currentVersion === version, `Expected installed version ${version}, got ${installed.currentVersion}`);
    assert(Boolean(installed.backupId), 'Mandatory pre-update backup must be created');
    assert(fs.existsSync(path.join(sandboxPaths.appInstallDir, 'dist', 'index.html')), 'Updated dist/index.html must exist');
    assert(fs.existsSync(path.join(sandboxPaths.appInstallDir, 'dist', 'my-smart-school-logo.png')), 'Updated logo must exist');
    assert(fs.readFileSync(userMarkerPath, 'utf8') === userMarkerData, 'User data must remain 100% intact after upgrade');
    console.log(`  [PASS] Full Offline ZIP Upgrade succeeded: v1.0.0 -> v${version} (pre-update backup: ${installed.backupId})`);

    // 4e. Duplicate/Same version install after upgrade must be blocked
    const reInspect = inspectZipUpdate(sandboxPaths, {
      fileName: zipFileName,
      zipBuffer,
      expectedSha256: zipSha256,
    });
    assert(!reInspect.valid && reInspect.versionStatus === 'same', 'Re-installing same version 1.0.1 must be blocked');
    console.log('  [PASS] Duplicate same-version re-install strictly blocked');
  } finally {
    fs.rmSync(sandboxRoot, { recursive: true, force: true });
  }

  console.log('\n==============================================================');
  console.log('  SUCCESS! VERIFIED OFFLINE UPDATE ZIP READY');
  console.log('==============================================================');
  console.log(`  File    : ${zipOutPath}`);
  console.log(`  Version : 1.0.0 -> ${version}`);
  console.log(`  Files   : ${allEntries.length} (incl. update-manifest.json)`);
  console.log(`  Size    : ${(zipBuffer.length / (1024 * 1024)).toFixed(2)} MB (${zipBuffer.length} bytes)`);
  console.log(`  SHA-256 : ${zipSha256}`);
  console.log('==============================================================\n');
}

main().catch((err) => {
  console.error('\n[OFFLINE UPDATE ZIP ERROR]', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
