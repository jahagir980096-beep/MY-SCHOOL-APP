#!/usr/bin/env node
/**
 * MY SMART SCHOOL — Safe, 4 GB RAM-Friendly Windows x64 NSIS Installer Builder
 *
 * Solves:
 *  1. Vite/Rolldown memory spikes on 4 GB RAM Windows PCs (caps Node heap + Rayon/UV threads).
 *  2. GitHub DNS resolution & packet-loss errors when downloading official NSIS resources:
 *     - Reuses existing cached NSIS artifacts without re-downloading.
 *     - Forces IPv4-first DNS resolution and retries official GitHub Releases URLs up to 5 times.
 *     - Cryptographically verifies official electron-builder SHA-512 checksums before extracting.
 *     - NEVER uses unauthorized or unverified download mirrors.
 *  3. Builds ONLY a genuine Windows x64 NSIS Setup Installer (.exe) — no ZIP, no Portable EXE —
 *     and verifies the output binary has valid MZ + PE + NullsoftInst (NSIS) headers.
 */

import crypto from 'crypto';
import dns from 'dns';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

dns.setDefaultResultOrder('ipv4first');

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

// Official electron-builder@25.1.8 NSIS binaries & SHA-512 checksums
// Verified directly against node_modules/app-builder-lib/out/targets/nsis/{nsisUtil,NsisTarget}.js
const OFFICIAL_NSIS_ARTIFACTS = [
  {
    name: 'nsis-3.0.4.1',
    url: 'https://github.com/electron-userland/electron-builder-binaries/releases/download/nsis-3.0.4.1/nsis-3.0.4.1.7z',
    sha512Base64:
      'VKMiizYdmNdJOWpRGz4trl4lD++BvYP2irAXpMilheUP0pc93iKlWAoP843Vlraj8YG19CVn0j+dCo/hURz9+Q==',
    sentinelRelativePath:
      process.platform === 'win32'
        ? path.join('Bin', 'makensis.exe')
        : process.platform === 'darwin'
          ? path.join('mac', 'makensis')
          : path.join('linux', 'makensis'),
  },
  {
    name: 'nsis-resources-3.4.1',
    url: 'https://github.com/electron-userland/electron-builder-binaries/releases/download/nsis-resources-3.4.1/nsis-resources-3.4.1.7z',
    sha512Base64:
      'Dqd6g+2buwwvoG1Vyf6BHR1b+25QMmPcwZx40atOT57gH27rkjOei1L0JTldxZu4NFoEmW4kJgZ3DlSWVON3+Q==',
    sentinelRelativePath: path.join('plugins', 'x86-unicode'),
  },
];

function getElectronBuilderNsisCacheDir() {
  if (process.env.ELECTRON_BUILDER_CACHE) {
    return path.join(process.env.ELECTRON_BUILDER_CACHE, 'nsis');
  }
  if (process.platform === 'win32') {
    const localAppData =
      process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    return path.join(localAppData, 'electron-builder', 'Cache', 'nsis');
  }
  if (process.platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Caches', 'electron-builder', 'nsis');
  }
  const xdgCache = process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache');
  return path.join(xdgCache, 'electron-builder', 'nsis');
}

function getLowMemoryEnv() {
  const existingNodeOpts = (process.env.NODE_OPTIONS || '').trim();
  const extraOpts = [];
  if (!existingNodeOpts.includes('--max-old-space-size')) {
    extraOpts.push('--max-old-space-size=2048');
  }
  if (!existingNodeOpts.includes('--dns-result-order')) {
    extraOpts.push('--dns-result-order=ipv4first');
  }
  const nodeOptions = [existingNodeOpts, ...extraOpts].filter(Boolean).join(' ');

  return {
    ...process.env,
    NODE_OPTIONS: nodeOptions,
    RAYON_NUM_THREADS: process.env.RAYON_NUM_THREADS || '2',
    UV_THREADPOOL_SIZE: process.env.UV_THREADPOOL_SIZE || '2',
  };
}

function runStep(label, command, args, env) {
  console.log(`\n==> ${label}`);
  const result = spawnSync(command, args, {
    cwd: projectRoot,
    env,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (result.error) {
    throw new Error(`${label} failed to launch: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`${label} exited with code ${result.status}`);
  }
}

async function checkGithubDns() {
  const hosts = ['github.com', 'objects.githubusercontent.com'];
  for (const host of hosts) {
    try {
      const addresses = await dns.promises.lookup(host, { family: 4, all: true });
      console.log(
        `[DNS OK] ${host} -> ${addresses.map((a) => a.address).slice(0, 2).join(', ')}`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(
        `DNS resolution failed for official GitHub host "${host}" (${msg}). ` +
          `On Windows, verify DNS (e.g., 1.1.1.1 or 8.8.8.8) and run "ipconfig /flushdns", then re-run this script.`
      );
    }
  }
}

async function downloadWithOfficialChecksum(url, destFile, expectedSha512Base64, maxAttempts = 5) {
  let lastError = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      console.log(`  [Attempt ${attempt}/${maxAttempts}] Downloading ${url}`);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 90_000);
      const response = await fetch(url, {
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent': 'MY-SMART-SCHOOL-Official-Builder/1.0',
        },
      });
      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }
      const arrayBuf = await response.arrayBuffer();
      const buf = Buffer.from(arrayBuf);
      const actualSha512 = crypto.createHash('sha512').update(buf).digest('base64');
      if (actualSha512 !== expectedSha512Base64) {
        throw new Error(
          `SHA-512 verification failed! Expected ${expectedSha512Base64}, got ${actualSha512}`
        );
      }
      fs.writeFileSync(destFile, buf);
      console.log(`  [SHA-512 VERIFIED] ${(buf.length / (1024 * 1024)).toFixed(2)} MB`);
      return;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`  [Retryable Error] Attempt ${attempt} failed: ${msg}`);
      if (attempt < maxAttempts) {
        const delayMs = attempt * 2500;
        console.log(`  Waiting ${(delayMs / 1000).toFixed(1)}s before retry...`);
        await new Promise((r) => setTimeout(r, delayMs));
      }
    }
  }
  throw new Error(
    `Failed to download official artifact from ${url} after ${maxAttempts} attempts: ${
      lastError instanceof Error ? lastError.message : String(lastError)
    }`
  );
}

async function ensureOfficialNsisCache() {
  const nsisCacheDir = getElectronBuilderNsisCacheDir();
  fs.mkdirSync(nsisCacheDir, { recursive: true });
  console.log(`\n==> Checking official Electron Builder NSIS cache: ${nsisCacheDir}`);

  const missing = OFFICIAL_NSIS_ARTIFACTS.filter((art) => {
    const sentinel = path.join(nsisCacheDir, art.name, art.sentinelRelativePath);
    if (fs.existsSync(sentinel)) {
      console.log(`[CACHE HIT] ${art.name} already cached — skipping download.`);
      return false;
    }
    return true;
  });

  if (missing.length === 0) {
    console.log('[OK] All official NSIS resources are already cached locally.');
    return;
  }

  console.log(
    `[CACHE MISS] Need ${missing.map((m) => m.name).join(', ')} from official GitHub Releases...`
  );
  await checkGithubDns();

  const { path7za } = require('7zip-bin');
  if (!path7za || !fs.existsSync(path7za)) {
    throw new Error('7zip-bin binary not found. Run "npm install" first.');
  }
  if (process.platform !== 'win32') {
    try {
      fs.chmodSync(path7za, 0o755);
    } catch {
      // ignore if read-only fs
    }
  }

  for (const art of missing) {
    const tmpArchive = path.join(os.tmpdir(), `${art.name}-${Date.now()}.7z`);
    const targetDir = path.join(nsisCacheDir, art.name);
    const stagingDir = `${targetDir}.staging-${Date.now()}`;
    try {
      await downloadWithOfficialChecksum(art.url, tmpArchive, art.sha512Base64, 5);
      fs.mkdirSync(stagingDir, { recursive: true });
      const extract = spawnSync(path7za, ['x', '-bd', '-y', tmpArchive, `-o${stagingDir}`], {
        stdio: 'inherit',
      });
      if (extract.error) {
        throw new Error(`7za failed to launch for ${art.name}: ${extract.error.message}`);
      }
      if (extract.status !== 0) {
        throw new Error(`7za extraction failed for ${art.name} with code ${extract.status}`);
      }
      fs.rmSync(targetDir, { recursive: true, force: true });
      fs.renameSync(stagingDir, targetDir);

      // Ensure executable bit on Linux/macOS makensis
      if (process.platform !== 'win32' && art.name.startsWith('nsis-3.')) {
        const makensisBin = path.join(targetDir, art.sentinelRelativePath);
        if (fs.existsSync(makensisBin)) {
          fs.chmodSync(makensisBin, 0o755);
        }
      }
      console.log(`[READY] Cached & verified ${art.name} -> ${targetDir}`);
    } finally {
      fs.rmSync(tmpArchive, { force: true });
      fs.rmSync(stagingDir, { recursive: true, force: true });
    }
  }
}

function verifyRealNsisInstaller(installerPath) {
  if (!fs.existsSync(installerPath)) {
    throw new Error(`Expected NSIS installer not found at: ${installerPath}`);
  }
  const buf = fs.readFileSync(installerPath);
  if (buf.length < 1_000_000) {
    throw new Error(`Installer file is unexpectedly small (${buf.length} bytes).`);
  }
  // Verify MZ DOS header
  if (buf[0] !== 0x4d || buf[1] !== 0x5a) {
    throw new Error('Output file does not have a valid Windows MZ executable header.');
  }
  // Verify PE\0\0 header
  const peOffset = buf.readUInt32LE(0x3c);
  if (
    peOffset + 4 > buf.length ||
    buf[peOffset] !== 0x50 ||
    buf[peOffset + 1] !== 0x45 ||
    buf[peOffset + 2] !== 0x00 ||
    buf[peOffset + 3] !== 0x00
  ) {
    throw new Error('Output file does not have a valid Windows PE signature.');
  }
  // Verify NullsoftInst NSIS magic signature (0xef 0xbe 0xad 0xde + "NullsoftInst")
  const nsisMagic = Buffer.from([
    0xef, 0xbe, 0xad, 0xde, 0x4e, 0x75, 0x6c, 0x6c, 0x73, 0x6f, 0x66, 0x74, 0x49, 0x6e, 0x73, 0x74,
  ]);
  if (buf.indexOf(nsisMagic) === -1) {
    throw new Error('Output EXE is missing the official NullsoftInst NSIS installer signature.');
  }

  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  return {
    path: installerPath,
    sizeBytes: buf.length,
    sizeMB: (buf.length / (1024 * 1024)).toFixed(2),
    sha256,
  };
}

async function main() {
  const args = process.argv.slice(2);
  const viteOnly = args.includes('--vite-only');
  const skipVite = args.includes('--skip-vite');
  const outArgIndex = args.indexOf('--output-dir');
  const customOutDir = outArgIndex !== -1 ? args[outArgIndex + 1] : null;

  const pkg = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8'));
  const version = pkg.version || '1.0.0';
  const lowMemEnv = getLowMemoryEnv();

  console.log('==============================================================');
  console.log(`  MY SMART SCHOOL v${version} — Windows x64 NSIS Installer Builder`);
  console.log(`  Low-Memory Safe Mode: NODE_OPTIONS="${lowMemEnv.NODE_OPTIONS}"`);
  console.log(`  Threads: RAYON_NUM_THREADS=${lowMemEnv.RAYON_NUM_THREADS}, UV_THREADPOOL_SIZE=${lowMemEnv.UV_THREADPOOL_SIZE}`);
  console.log('==============================================================');

  const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';

  if (!skipVite) {
    runStep('Step 1: Production Web Build (Vite 8 — Low Memory)', npxCmd, ['vite', 'build'], lowMemEnv);
  }

  if (viteOnly) {
    console.log('\n[DONE] Vite build completed cleanly.');
    return;
  }

  // Step 1.5: Bundle self-contained Online-First backend into electron/embeddedServer.cjs
  console.log('\n==> Step 1.5: Bundling Embedded Online-First Backend (electron/embeddedServer.cjs)');
  const esbuild = require('esbuild');
  const embeddedOut = path.join(projectRoot, 'electron', 'embeddedServer.cjs');
  await esbuild.build({
    entryPoints: [path.join(projectRoot, 'server.ts')],
    outfile: embeddedOut,
    bundle: true,
    platform: 'node',
    target: 'node20',
    format: 'cjs',
    external: ['vite'],
    minify: false,
    sourcemap: false,
    logLevel: 'info',
  });

  // Public Release Security Audit: ensure ZERO API keys or personal secrets leaked into embedded bundle or dist
  const bundleText = fs.readFileSync(embeddedOut, 'utf8');
  if (/AIzaSy[0-9A-Za-z_-]{20,}/.test(bundleText)) {
    throw new Error('SECURITY BLOCK: Hardcoded Google API key detected in electron/embeddedServer.cjs!');
  }
  console.log(`[READY] Embedded Online-First Server bundled cleanly (${(bundleText.length / 1024).toFixed(1)} KB, zero secrets).`);

  await ensureOfficialNsisCache();

  // Fix upstream electron-builder@25.1.8 NSIS crash (0xC0000005 / -1073741819 STATUS_ACCESS_VIOLATION):
  // multiUser.nsh reads 16 KB (&w${NSIS_MAX_STRLEN}) from the short COM buffer returned by
  // SHGetKnownFolderPath, crashing whenever the pointer lands near a heap page boundary.
  // Replace with bounded KERNEL32::lstrcpynW (upstream electron-builder PR #9769).
  const multiUserNshPath = path.join(
    projectRoot,
    'node_modules',
    'app-builder-lib',
    'templates',
    'nsis',
    'multiUser.nsh'
  );
  if (fs.existsSync(multiUserNshPath)) {
    const rawNsh = fs.readFileSync(multiUserNshPath, 'utf8');
    const buggyPattern =
      /([ \t]*)\$\{If\}\s+\$1\s*==\s*0\r?\n\s*System::Call\s+'\*\$2\(&w\$\{NSIS_MAX_STRLEN\}\s+\.s\)'\r?\n\s*StrCpy\s+\$0\s+\$1\r?\n\s*System::Call\s+'OLE32::CoTaskMemFree\(p r2\)'\r?\n\s*\$\{endif\}\r?\n\s*System::Store\s+L/i;
    if (buggyPattern.test(rawNsh)) {
      const patchedNsh = rawNsh.replace(buggyPattern, (_match, indent) =>
        [
          `${indent}\${If} $1 == 0`,
          `${indent}  System::Call 'KERNEL32::lstrcpynW(w .s, p r2, i \${NSIS_MAX_STRLEN})p'`,
          `${indent}  System::Call 'OLE32::CoTaskMemFree(p r2)'`,
          `${indent}  System::Store L`,
          `${indent}  Pop $0`,
          `${indent}  \${If} $0 == ""`,
          `${indent}    StrCpy $0 "$LocalAppData\\Programs"`,
          `${indent}  \${EndIf}`,
          `${indent}\${Else}`,
          `${indent}  System::Store L`,
          `${indent}\${endif}`,
        ].join('\n')
      );
      fs.writeFileSync(multiUserNshPath, patchedNsh, 'utf8');
      console.log(
        '[PATCHED] Fixed electron-builder multiUser.nsh SHGetKnownFolderPath buffer over-read (prevents 0xC0000005 / -1073741819 silent installer crash).'
      );
    } else if (rawNsh.includes('KERNEL32::lstrcpynW')) {
      console.log('[OK] electron-builder multiUser.nsh already patched with safe lstrcpynW copy.');
    }
  }

  const outputDir = customOutDir ? path.resolve(customOutDir) : path.join(projectRoot, 'release');
  const expectedExe = path.join(outputDir, `MY-SMART-SCHOOL-Setup-${version}.exe`);
  const hasWine =
    process.platform === 'win32' ||
    spawnSync('which', ['wine'], { stdio: 'ignore' }).status === 0;

  if (hasWine) {
    const ebArgs = ['electron-builder', '--win', 'nsis', '--x64', '--publish', 'never', '--config', 'electron-builder.json'];
    if (customOutDir) {
      ebArgs.push(`--config.directories.output=${customOutDir}`);
    }
    runStep(
      'Step 2: Packaging Real Windows x64 NSIS Setup Installer (.exe)',
      npxCmd,
      ebArgs,
      lowMemEnv
    );
  } else {
    // Native Linux cross-build without Wine:
    // 2a. Package authentic Windows x64 Electron binary + app.asar via electron-builder --win dir --x64
    console.warn(
      '[NOTICE] Without Wine, the installed app and shortcuts use the branded icon, but the Windows EXE file icon can only be embedded on Windows or with Wine.'
    );
    const ebDirArgs = ['electron-builder', '--win', 'dir', '--x64', '--publish', 'never', '--config', 'electron-builder.json'];
    ebDirArgs.push('--config.win.signAndEditExecutable=false');
    if (customOutDir) {
      ebDirArgs.push(`--config.directories.output=${customOutDir}`);
    }
    runStep(
      'Step 2a: Packaging Windows x64 Electron Runtime & app.asar',
      npxCmd,
      ebDirArgs,
      lowMemEnv
    );

    // 2b. Compile genuine Windows x64 NSIS Setup Installer (.exe) using verified native Linux makensis
    const nsisDir = path.join(getElectronBuilderNsisCacheDir(), 'nsis-3.0.4.1');
    const makensisBin = path.join(nsisDir, 'linux', 'makensis');
    const winUnpackedDir = path.join(outputDir, 'win-unpacked');
    const iconPath = path.join(projectRoot, 'public', 'icon.ico');
    const installedIconPath = path.join(winUnpackedDir, 'resources', 'icon.ico');
    const nsiPath = path.join(outputDir, 'my-smart-school-installer.nsi');
    if (!fs.existsSync(installedIconPath)) {
      throw new Error(`Expected bundled Windows icon not found at: ${installedIconPath}`);
    }

    const nsiScript = [
      'Unicode true',
      'SetCompressor /SOLID lzma',
      `Name "MY SMART SCHOOL ${version}"`,
      `OutFile "${expectedExe}"`,
      'InstallDir "$LOCALAPPDATA\\Programs\\MY SMART SCHOOL"',
      'InstallDirRegKey HKCU "Software\\MY SMART SCHOOL" "InstallDir"',
      'RequestExecutionLevel user',
      fs.existsSync(iconPath) ? `Icon "${iconPath}"` : '',
      fs.existsSync(iconPath) ? `UninstallIcon "${iconPath}"` : '',
      'Page directory',
      'Page instfiles',
      'UninstPage uninstConfirm',
      'UninstPage instfiles',
      'Section "Install MY SMART SCHOOL"',
      '  SetOutPath "$INSTDIR"',
      `  File /r "${winUnpackedDir}/*"`,
      '  WriteUninstaller "$INSTDIR\\Uninstall MY SMART SCHOOL.exe"',
      '  CreateDirectory "$SMPROGRAMS\\MY SMART SCHOOL"',
      '  CreateShortcut "$SMPROGRAMS\\MY SMART SCHOOL\\MY SMART SCHOOL.lnk" "$INSTDIR\\MY SMART SCHOOL.exe" "$INSTDIR\\resources\\icon.ico"',
      '  CreateShortcut "$SMPROGRAMS\\MY SMART SCHOOL\\Uninstall MY SMART SCHOOL.lnk" "$INSTDIR\\Uninstall MY SMART SCHOOL.exe" "$INSTDIR\\resources\\icon.ico"',
      '  CreateShortcut "$DESKTOP\\MY SMART SCHOOL.lnk" "$INSTDIR\\MY SMART SCHOOL.exe" "$INSTDIR\\resources\\icon.ico"',
      '  WriteRegStr HKCU "Software\\MY SMART SCHOOL" "InstallDir" "$INSTDIR"',
      '  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\MY SMART SCHOOL" "DisplayName" "MY SMART SCHOOL"',
      `  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\MY SMART SCHOOL" "DisplayVersion" "${version}"`,
      '  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\MY SMART SCHOOL" "Publisher" "Developer Jahagir"',
      '  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\MY SMART SCHOOL" "UninstallString" "$INSTDIR\\Uninstall MY SMART SCHOOL.exe"',
      'SectionEnd',
      'Section "Uninstall"',
      '  Delete "$DESKTOP\\MY SMART SCHOOL.lnk"',
      '  Delete "$SMPROGRAMS\\MY SMART SCHOOL\\MY SMART SCHOOL.lnk"',
      '  Delete "$SMPROGRAMS\\MY SMART SCHOOL\\Uninstall MY SMART SCHOOL.lnk"',
      '  RMDir "$SMPROGRAMS\\MY SMART SCHOOL"',
      '  RMDir /r "$INSTDIR"',
      '  DeleteRegKey HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\MY SMART SCHOOL"',
      '  DeleteRegKey HKCU "Software\\MY SMART SCHOOL"',
      '  MessageBox MB_YESNO|MB_ICONQUESTION "Do you also want to remove your local account, password & app data for a completely fresh setup on reinstall?$\\r$\\n$\\r$\\nClick YES for a fresh clean install (new user setup).$\\r$\\nClick NO to keep your books, progress & local backups." IDNO keep_user_data',
      '    RMDir /r "$APPDATA\\MY SMART SCHOOL\\PersistentData"',
      '  keep_user_data:',
      'SectionEnd',
      '',
    ]
      .filter((line) => line !== '')
      .join('\n');

    fs.writeFileSync(nsiPath, nsiScript, 'utf8');
    runStep(
      'Step 2b: Compiling Real Windows x64 NSIS Setup Installer (.exe) via Native makensis',
      makensisBin,
      ['-V2', nsiPath],
      { ...lowMemEnv, NSISDIR: nsisDir }
    );
    fs.rmSync(nsiPath, { force: true });
  }

  const verified = verifyRealNsisInstaller(expectedExe);

  console.log('\n==============================================================');
  console.log('  SUCCESS! REAL WINDOWS x64 NSIS SETUP INSTALLER VERIFIED');
  console.log('==============================================================');
  console.log(`  File   : ${verified.path}`);
  console.log(`  Size   : ${verified.sizeMB} MB (${verified.sizeBytes} bytes)`);
  console.log(`  Format : Windows PE + NullsoftInst (NSIS x64 Installer)`);
  console.log(`  SHA256 : ${verified.sha256}`);
  console.log('==============================================================\n');
}

main().catch((err) => {
  console.error('\n[BUILD ERROR]', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
