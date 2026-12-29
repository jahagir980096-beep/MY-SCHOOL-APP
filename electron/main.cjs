const path = require('path');
const fs = require('fs');
const https = require('https');
const { spawn } = require('child_process');
const { app, BrowserWindow, session, Menu, ipcMain, dialog, powerMonitor, shell } = require('electron');
const { ElectronSilentBackupManager } = require('./silentBackup.cjs');

if (process.platform === 'win32') {
  app.setAppUserModelId('com.mysmartschool.desktop');
}

// Dedicated persistent user data directory (completely outside installation directory)
// so ZIP & EXE updates NEVER overwrite or delete student, parent, teacher, or PDF data.
const persistentUserDataDir = path.join(
  app.getPath('appData'),
  'MY SMART SCHOOL',
  'PersistentData'
);
try {
  fs.mkdirSync(persistentUserDataDir, { recursive: true });
  app.setPath('userData', persistentUserDataDir);
} catch {
  // Fallback to default Electron userData if restricted
}

const silentBackup = new ElectronSilentBackupManager(app.getPath('userData'));

// Enforce single instance so local IndexedDB & Local Backup storage stay consistent
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
}

let mainWindow = null;
let allowImmediateClose = false;
let shutdownBackupPromise = null;
let pendingShutdownResolver = null;
let embeddedServerInstance = null;
let embeddedBaseUrl = null;

function parseBuildNumber(ver) {
  const m = /-b(?:gh)?(\d+)/i.exec(String(ver || ''));
  return m ? parseInt(m[1], 10) || 0 : 0;
}

function compareSemverLocal(a, b) {
  const sa = String(a || '0.0.0').replace(/^v/i, '');
  const sb = String(b || '0.0.0').replace(/^v/i, '');
  const pa = sa.split('-')[0].split('.').map((n) => parseInt(n, 10) || 0);
  const pb = sb.split('-')[0].split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0) ? 1 : -1;
  }
  const ba = parseBuildNumber(sa);
  const bb = parseBuildNumber(sb);
  if (ba > 0 && bb > 0 && ba !== bb) return ba > bb ? 1 : -1;
  return 0;
}

function readBundledAppVersion() {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
    return pkg && pkg.version ? String(pkg.version) : '1.0.0';
  } catch {
    return '1.0.0';
  }
}

function isRuntimeOverlayNewerThanBundle(userDataDir) {
  const runtimeDir = path.join(userDataDir, 'app-runtime');
  const distIndex = path.join(runtimeDir, 'dist', 'index.html');
  if (!fs.existsSync(distIndex)) return false;
  try {
    const verFile = path.join(runtimeDir, 'version.json');
    if (!fs.existsSync(verFile)) return false;
    const parsed = JSON.parse(fs.readFileSync(verFile, 'utf8'));
    const runtimeVer = parsed && parsed.version ? String(parsed.version) : '0.0.0';
    return compareSemverLocal(runtimeVer, readBundledAppVersion()) > 0;
  } catch {
    return false;
  }
}

async function startEmbeddedOnlineServer() {
  if (embeddedBaseUrl) return embeddedBaseUrl;
  const serverBundlePath = path.join(__dirname, 'embeddedServer.cjs');
  if (!fs.existsSync(serverBundlePath)) {
    return null;
  }

  try {
    process.env.NODE_ENV = 'production';
    process.env.MY_SMART_SCHOOL_PROD = '1';
    process.env.MY_SMART_SCHOOL_EMBEDDED = '1';
    process.env.MY_SMART_SCHOOL_HOST = '127.0.0.1';
    process.env.MY_SMART_SCHOOL_DATA_DIR = app.getPath('userData');
    const updatedDistDir = path.join(app.getPath('userData'), 'app-runtime', 'dist');
    const useOverlay = isRuntimeOverlayNewerThanBundle(app.getPath('userData'));
    process.env.MY_SMART_SCHOOL_DIST_DIR = useOverlay
      ? updatedDistDir
      : path.join(__dirname, '..', 'dist');

    const mod = require(serverBundlePath);
    if (typeof mod.startServer !== 'function') {
      return null;
    }

    // Use a deterministic localhost port so Electron keeps the exact same origin
    // (preserving IndexedDB downloaded PDFs & localStorage across restarts/updates).
    const preferredPorts = [34789, 34790, 34791, 34792, 34793, 0];
    let started = null;
    let lastErr = null;
    for (const candidatePort of preferredPorts) {
      try {
        started = await mod.startServer({ port: candidatePort, host: '127.0.0.1' });
        break;
      } catch (err) {
        lastErr = err;
        if (err && err.code !== 'EADDRINUSE' && err.code !== 'EACCES') {
          throw err;
        }
      }
    }
    if (!started) {
      throw lastErr || new Error('Unable to bind embedded server port.');
    }
    embeddedServerInstance = started.server || null;
    embeddedBaseUrl = `http://127.0.0.1:${started.port}`;
    return embeddedBaseUrl;
  } catch (err) {
    console.error('[MY SMART SCHOOL] Embedded online server failed to start:', err);
    return null;
  }
}

function stopEmbeddedServer() {
  if (embeddedServerInstance) {
    try {
      embeddedServerInstance.close();
    } catch {
      // ignore close error
    }
    embeddedServerInstance = null;
  }
}

function runGuaranteedShutdownBackup(trigger = 'shutdown') {
  if (shutdownBackupPromise) return shutdownBackupPromise;

  shutdownBackupPromise = new Promise((resolve) => {
    if (!mainWindow || mainWindow.isDestroyed() || mainWindow.webContents.isDestroyed()) {
      resolve({ ok: true, skipped: true });
      return;
    }

    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      pendingShutdownResolver = null;
      resolve(result);
    };

    const timer = setTimeout(() => {
      silentBackup.markPendingRetry(
        `Silent ${trigger} backup exceeded wait window; scheduled for automatic retry on next start.`
      );
      finish({ ok: false, timedOut: true });
    }, 12000);

    pendingShutdownResolver = (result) => {
      if (!result || !result.verified) {
        silentBackup.markPendingRetry(
          (result && result.error) || `Silent ${trigger} backup incomplete; scheduled for retry.`
        );
      }
      finish(result || { ok: false });
    };

    try {
      mainWindow.webContents.send('backup:request-shutdown', { trigger });
    } catch (err) {
      silentBackup.markPendingRetry(err instanceof Error ? err.message : 'IPC send failed on shutdown.');
      finish({ ok: false });
    }
  });

  return shutdownBackupPromise;
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1366,
    height: 860,
    minWidth: 1024,
    minHeight: 640,
    show: false,
    title: 'MY SMART SCHOOL',
    icon:
      process.platform === 'win32'
        ? app.isPackaged
          ? path.join(process.resourcesPath, 'icon.ico')
          : path.join(__dirname, '..', 'public', 'icon.ico')
        : path.join(__dirname, '..', 'public', 'pwa-512x512.png'),
    autoHideMenuBar: true,
    backgroundColor: '#EFF6FF',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false,
    },
  });

  // Remove default application menu for a clean full-screen desktop app feel
  Menu.setApplicationMenu(null);

  // Maximize cleanly on launch for true Full-Screen Desktop/Laptop presentation
  mainWindow.once('ready-to-show', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.maximize();
    mainWindow.show();
  });

  const REMOTE_APP_URL = 'https://school.erpshop.workers.dev';
  const isTrustedAuthOrAppUrl = (rawUrl) => {
    try {
      const parsed = new URL(rawUrl);
      const origin = parsed.origin.toLowerCase();
      if (origin === REMOTE_APP_URL) return true;
      if (embeddedBaseUrl && rawUrl.startsWith(embeddedBaseUrl)) return true;
      if (rawUrl.startsWith('file://')) return true;
      const host = parsed.hostname.toLowerCase();
      return (
        host === 'accounts.google.com' ||
        host === 'apis.google.com' ||
        host === 'www.google.com' ||
        host === 'intricate-hull-0kpm1.firebaseapp.com' ||
        host.endsWith('.firebaseapp.com') ||
        host.endsWith('.googleusercontent.com')
      );
    } catch {
      return false;
    }
  };

  // Allow trusted Google/Firebase OAuth popups for Gmail Sign-In; block untrusted windows
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isTrustedAuthOrAppUrl(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          autoHideMenuBar: true,
          width: 520,
          height: 680,
          webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
          },
        },
      };
    }
    return { action: 'deny' };
  });

  // Allow navigation to live auto-updating app origin, local fallback, and Google/Firebase OAuth
  mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
    if (!isTrustedAuthOrAppUrl(targetUrl)) {
      event.preventDefault();
    }
  });

  // Load local packaged Desktop app directly (no web dependency!)
  const loadLocalApp = () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (embeddedBaseUrl) {
      void mainWindow.loadURL(embeddedBaseUrl);
    } else {
      const updatedIndex = path.join(app.getPath('userData'), 'app-runtime', 'dist', 'index.html');
      const indexPath =
        isRuntimeOverlayNewerThanBundle(app.getPath('userData')) && fs.existsSync(updatedIndex)
          ? updatedIndex
          : path.join(__dirname, '..', 'dist', 'index.html');
      void mainWindow.loadFile(indexPath);
    }
  };

  // Support F11 fullscreen toggle
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
      event.preventDefault();
    }
  });

  // Guaranteed automatic silent local backup before closing window (zero popups / zero manual click)
  mainWindow.on('close', (event) => {
    if (allowImmediateClose) return;
    event.preventDefault();
    try {
      mainWindow.hide();
    } catch {
      // ignore if already hidden
    }
    runGuaranteedShutdownBackup('shutdown').finally(() => {
      stopEmbeddedServer();
      allowImmediateClose = true;
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.destroy();
      }
      app.quit();
    });
  });

  loadLocalApp();

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Safe IPC handlers for desktop Update Center & System Paths
ipcMain.handle('update:getPaths', () => ({
  appName: 'MY SMART SCHOOL',
  version: app.getVersion() || '1.0.0',
  installDir: path.dirname(app.getPath('exe')),
  persistentDataDir: app.getPath('userData'),
  platform: process.platform,
  onlineServerUrl: embeddedBaseUrl,
}));

// Safe IPC handlers for Automatic Silent Local Backup & One-Time Parental Setup Persistence
ipcMain.handle('backup:saveSilent', (_event, params) => {
  const safeParams = params && typeof params === 'object' ? params : {};
  return silentBackup.saveVerifiedBackup(safeParams.payload, {
    trigger: safeParams.trigger || 'periodic',
    skipIfUnchanged: safeParams.skipIfUnchanged !== false,
  });
});

ipcMain.handle('backup:getStatus', () => silentBackup.getStatus());

ipcMain.handle('backup:loadLatest', () => silentBackup.loadVerifiedBackup());

ipcMain.handle('backup:loadById', (_event, backupId) =>
  silentBackup.loadVerifiedBackup(typeof backupId === 'string' ? backupId : undefined)
);

ipcMain.handle('setup:saveState', (_event, accountRecord) =>
  silentBackup.saveParentSetupState(accountRecord)
);

ipcMain.handle('setup:getState', () => silentBackup.readParentSetupState());

ipcMain.on('backup:shutdownDone', (_event, result) => {
  if (typeof pendingShutdownResolver === 'function') {
    pendingShutdownResolver(result);
  }
});

let lastApprovedUpdateFilePath = null;

ipcMain.handle('update:selectFile', async (_event, kind) => {
  const isExe = kind === 'exe';
  const result = await dialog.showOpenDialog(mainWindow, {
    title: isExe
      ? 'Select MY SMART SCHOOL Update Installer (.exe)'
      : 'Select MY SMART SCHOOL Update Package (.zip)',
    properties: ['openFile'],
    filters: isExe
      ? [{ name: 'Windows Installer (.exe)', extensions: ['exe'] }]
      : [{ name: 'Update Package (.zip)', extensions: ['zip'] }],
  });
  if (result.canceled || !result.filePaths.length) {
    return null;
  }
  const filePath = result.filePaths[0];
  lastApprovedUpdateFilePath = filePath;
  const stat = fs.statSync(filePath);
  return {
    filePath,
    fileName: path.basename(filePath),
    sizeBytes: stat.size,
  };
});

ipcMain.handle('update:readApprovedFile', async () => {
  if (!lastApprovedUpdateFilePath || !fs.existsSync(lastApprovedUpdateFilePath)) {
    return null;
  }
  const buf = fs.readFileSync(lastApprovedUpdateFilePath);
  return {
    fileName: path.basename(lastApprovedUpdateFilePath),
    sizeBytes: buf.length,
    base64: buf.toString('base64'),
  };
});

const REMOTE_UPDATE_ORIGIN = 'https://school.erpshop.workers.dev';
const ALLOWED_UPDATE_HOSTS = new Set([
  'school.erpshop.workers.dev',
  'github.com',
  'api.github.com',
  'objects.githubusercontent.com',
  'github-releases.githubusercontent.com',
  'release-assets.githubusercontent.com',
]);

function validateHttpsUpdateUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || '').trim());
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (!ALLOWED_UPDATE_HOSTS.has(host)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function fetchJsonHttps(rawUrl, redirectsLeft = 4) {
  return new Promise((resolve, reject) => {
    const parsed = validateHttpsUpdateUrl(rawUrl);
    if (!parsed) {
      reject(new Error('Untrusted or invalid update URL.'));
      return;
    }
    const req = https.get(
      parsed.toString(),
      {
        headers: {
          'User-Agent': 'MY-SMART-SCHOOL-Desktop-Updater',
          Accept: 'application/json',
          'Cache-Control': 'no-cache',
        },
        timeout: 12000,
      },
      (res) => {
        const status = res.statusCode || 0;
        if ([301, 302, 303, 307, 308].includes(status) && res.headers.location && redirectsLeft > 0) {
          res.resume();
          const nextUrl = new URL(res.headers.location, parsed).toString();
          resolve(fetchJsonHttps(nextUrl, redirectsLeft - 1));
          return;
        }
        if (status < 200 || status >= 300) {
          res.resume();
          reject(new Error(`Update server returned HTTP ${status}.`));
          return;
        }
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          body += chunk;
          if (body.length > 512 * 1024) {
            req.destroy(new Error('Update manifest exceeded size limit.'));
          }
        });
        res.on('end', () => {
          try {
            resolve(JSON.parse(body));
          } catch {
            reject(new Error('Invalid update manifest JSON.'));
          }
        });
      }
    );
    req.on('timeout', () => req.destroy(new Error('Update check timed out.')));
    req.on('error', reject);
  });
}

function downloadVerifiedExeHttps(rawUrl, destPath, redirectsLeft = 5) {
  const MAX_EXE_BYTES = 250 * 1024 * 1024;
  return new Promise((resolve, reject) => {
    const parsed = validateHttpsUpdateUrl(rawUrl);
    if (!parsed) {
      reject(new Error('Untrusted EXE download URL.'));
      return;
    }
    const req = https.get(
      parsed.toString(),
      {
        headers: { 'User-Agent': 'MY-SMART-SCHOOL-Desktop-Updater' },
        timeout: 120000,
      },
      (res) => {
        const status = res.statusCode || 0;
        if ([301, 302, 303, 307, 308].includes(status) && res.headers.location && redirectsLeft > 0) {
          res.resume();
          const nextUrl = new URL(res.headers.location, parsed).toString();
          resolve(downloadVerifiedExeHttps(nextUrl, destPath, redirectsLeft - 1));
          return;
        }
        if (status < 200 || status >= 300) {
          res.resume();
          reject(new Error(`Installer download failed (HTTP ${status}).`));
          return;
        }
        const contentLen = Number(res.headers['content-length'] || 0);
        if (contentLen > MAX_EXE_BYTES) {
          res.resume();
          reject(new Error('Installer exceeded 250 MB safety limit.'));
          return;
        }
        fs.mkdirSync(path.dirname(destPath), { recursive: true });
        const out = fs.createWriteStream(destPath);
        let received = 0;
        res.on('data', (chunk) => {
          received += chunk.length;
          if (received > MAX_EXE_BYTES) {
            out.destroy();
            req.destroy(new Error('Installer exceeded 250 MB safety limit.'));
          }
        });
        res.pipe(out);
        out.on('finish', () => {
          out.close(() => {
            try {
              const stat = fs.statSync(destPath);
              if (stat.size < 1024 * 1024) {
                fs.unlinkSync(destPath);
                reject(new Error('Downloaded installer appears incomplete or invalid.'));
                return;
              }
              const fd = fs.openSync(destPath, 'r');
              const magic = Buffer.alloc(2);
              fs.readSync(fd, magic, 0, 2, 0);
              fs.closeSync(fd);
              if (magic[0] !== 0x4d || magic[1] !== 0x5a) {
                fs.unlinkSync(destPath);
                reject(new Error('Downloaded file is not a valid Windows executable (MZ header missing).'));
                return;
              }
              resolve({ filePath: destPath, sizeBytes: stat.size });
            } catch (err) {
              reject(err);
            }
          });
        });
        out.on('error', reject);
      }
    );
    req.on('timeout', () => req.destroy(new Error('Installer download timed out.')));
    req.on('error', reject);
  });
}

function isValidGithubRepoSlug(raw) {
  const s = String(raw || '').trim();
  return /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(s) ? s : null;
}

const DEFAULT_GITHUB_REPO = 'jahagir980096-beep/MY-SCHOOL-APP';

function readKnownGithubRepo() {
  const repoMetaPath = path.join(app.getPath('userData'), 'update-repo.json');
  try {
    if (fs.existsSync(repoMetaPath)) {
      const parsed = JSON.parse(fs.readFileSync(repoMetaPath, 'utf8'));
      const valid = isValidGithubRepoSlug(parsed && parsed.githubRepo);
      if (valid) return valid;
    }
  } catch {
    // ignore
  }
  const candidateManifests = [
    path.join(app.getPath('userData'), 'app-runtime', 'dist', 'version.json'),
    path.join(__dirname, '..', 'dist', 'version.json'),
  ];
  for (const manifestPath of candidateManifests) {
    try {
      if (fs.existsSync(manifestPath)) {
        const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        const valid = isValidGithubRepoSlug(parsed && parsed.githubRepo);
        if (valid) return valid;
      }
    } catch {
      // ignore
    }
  }
  return DEFAULT_GITHUB_REPO;
}

function saveKnownGithubRepo(rawRepo) {
  const valid = isValidGithubRepoSlug(rawRepo);
  if (!valid) return;
  try {
    const repoMetaPath = path.join(app.getPath('userData'), 'update-repo.json');
    fs.writeFileSync(repoMetaPath, JSON.stringify({ githubRepo: valid }), 'utf8');
  } catch {
    // ignore
  }
}

async function fetchGithubDirectManifest(githubRepo) {
  const valid = isValidGithubRepoSlug(githubRepo);
  if (!valid) return null;
  try {
    const direct = await fetchJsonHttps(
      `https://github.com/${valid}/releases/latest/download/latest-release.json?_ts=${Date.now()}`
    );
    if (direct && direct.version) return direct;
  } catch {
    // fallback to GitHub Releases REST API
  }
  try {
    const rel = await fetchJsonHttps(`https://api.github.com/repos/${valid}/releases/latest`);
    const tag = String((rel && rel.tag_name) || '').trim();
    const verMatch = /(\d+\.\d+\.\d+)/.exec(tag);
    const runMatch = /-b(\d+)/i.exec(tag);
    const version = verMatch ? verMatch[1] : null;
    if (!version) return null;
    const assets = Array.isArray(rel && rel.assets) ? rel.assets : [];
    const exeAsset = assets.find((a) => String((a && a.name) || '').toLowerCase().endsWith('.exe'));
    const apkAsset = assets.find((a) => String((a && a.name) || '').toLowerCase().endsWith('.apk'));
    return {
      version,
      buildNumber: runMatch ? `${version}-bgh${runMatch[1]}` : version,
      githubRepo: valid,
      releaseUrl: (rel && rel.html_url) || `https://github.com/${valid}/releases/latest`,
      exeUrl: exeAsset && exeAsset.browser_download_url ? exeAsset.browser_download_url : null,
      apkUrl: apkAsset && apkAsset.browser_download_url ? apkAsset.browser_download_url : null,
    };
  } catch {
    return null;
  }
}

ipcMain.handle('update:checkNativeRelease', async () => {
  const currentVersion = readBundledAppVersion() || app.getVersion() || '1.0.0';
  const knownRepo = readKnownGithubRepo();
  let manifest = null;
  let primaryErr = null;

  // Primary: check GitHub Public Releases directly (zero dependency on Cloudflare web host!)
  try {
    manifest = await fetchGithubDirectManifest(knownRepo);
    if (manifest && manifest.githubRepo) {
      saveKnownGithubRepo(manifest.githubRepo);
    }
  } catch (err) {
    primaryErr = err;
  }

  // Secondary fallback: only try Cloudflare manifest if GitHub Releases returned nothing
  if (!manifest) {
    try {
      manifest = await fetchJsonHttps(`${REMOTE_UPDATE_ORIGIN}/version.json?_ts=${Date.now()}`);
      if (manifest && manifest.githubRepo) {
        saveKnownGithubRepo(manifest.githubRepo);
      }
    } catch (err) {
      if (!primaryErr) primaryErr = err;
    }
  }

  if (!manifest) {
    return {
      ok: false,
      currentVersion,
      error:
        primaryErr instanceof Error
          ? primaryErr.message
          : 'Could not check GitHub Releases for desktop updates.',
    };
  }

  const latestVersion = manifest.version ? String(manifest.version).trim() : currentVersion;
  const latestWithBuild = manifest.buildNumber ? String(manifest.buildNumber).trim() : latestVersion;
  const exeUrl =
    typeof manifest.exeUrl === 'string' && validateHttpsUpdateUrl(manifest.exeUrl)
      ? manifest.exeUrl
      : null;
  const apkUrl =
    typeof manifest.apkUrl === 'string' && validateHttpsUpdateUrl(manifest.apkUrl)
      ? manifest.apkUrl
      : null;
  const releaseUrl =
    typeof manifest.releaseUrl === 'string' && validateHttpsUpdateUrl(manifest.releaseUrl)
      ? manifest.releaseUrl
      : `https://github.com/${knownRepo}/releases/latest`;
  const updateAvailable = compareSemverLocal(latestWithBuild, currentVersion) > 0;
  return {
    ok: true,
    currentVersion,
    latestVersion,
    buildNumber: manifest.buildNumber ? String(manifest.buildNumber) : null,
    updateAvailable,
    exeUrl,
    apkUrl,
    releaseUrl,
  };
});

ipcMain.handle('update:installExeFromUrl', async (_event, rawExeUrl) => {
  if (process.platform !== 'win32') {
    return { ok: false, error: 'Automatic EXE installation is only available on Windows.' };
  }
  const safeUrl = validateHttpsUpdateUrl(rawExeUrl);
  if (!safeUrl) {
    return { ok: false, error: 'Invalid or untrusted update installer URL.' };
  }
  try {
    const targetPath = path.join(app.getPath('userData'), 'pending-update', 'MY-SMART-SCHOOL-Update.exe');
    await downloadVerifiedExeHttps(safeUrl.toString(), targetPath);
    const child = spawn(targetPath, ['/S'], {
      detached: true,
      stdio: 'ignore',
    });
    await new Promise((resolve, reject) => {
      let settled = false;
      child.once('error', (err) => {
        if (settled) return;
        settled = true;
        reject(err);
      });
      child.once('spawn', () => {
        if (settled) return;
        settled = true;
        resolve();
      });
    });
    child.unref();
    await runGuaranteedShutdownBackup('shutdown');
    stopEmbeddedServer();
    allowImmediateClose = true;
    app.quit();
    return { ok: true, filePath: targetPath };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to download and install EXE update.',
    };
  }
});

ipcMain.handle('update:openExternalSafe', async (_event, rawUrl) => {
  const parsed = validateHttpsUpdateUrl(rawUrl);
  if (!parsed) return false;
  await shell.openExternal(parsed.toString());
  return true;
});

ipcMain.handle('app:relaunch', async () => {
  await runGuaranteedShutdownBackup('shutdown');
  stopEmbeddedServer();
  allowImmediateClose = true;
  app.relaunch();
  app.exit(0);
  return true;
});

app.on('before-quit', (event) => {
  if (allowImmediateClose) {
    stopEmbeddedServer();
    return;
  }
  event.preventDefault();
  runGuaranteedShutdownBackup('shutdown').finally(() => {
    stopEmbeddedServer();
    allowImmediateClose = true;
    app.quit();
  });
});

if (gotTheLock) app.whenReady().then(async () => {
  // Start embedded Online-First Express backend on localhost (127.0.0.1)
  // Enables CDC/E-Pustakalaya online PDF downloads, Gemini Teacher, Voice TTS, Auth & Local Backup in EXE!
  await startEmbeddedOnlineServer();

  // Clear stale HTTP cache ONLY on startup (never touches IndexedDB, localStorage, or PersistentData)
  // so EXE always pulls the latest deployed version immediately on launch.
  try {
    await session.defaultSession.clearCache();
  } catch {
    // non-fatal
  }

  // Grant microphone & audio permissions cleanly for Voice / Digital Teacher
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    const allowedPermissions = new Set(['media', 'audioCapture', 'fullscreen', 'clipboard-sanitized-write']);
    callback(allowedPermissions.has(permission));
  });

  // Allow Blob & PDF downloads (local JSON backup exports, CDC PDFs, A4 reports) smoothly
  session.defaultSession.on('will-download', (_event, item) => {
    item.once('done', () => {});
  });

  createMainWindow();

  // Trigger silent local backup on system sleep/suspend or OS shutdown (power-failure & shutdown protection)
  try {
    powerMonitor.on('suspend', () => {
      if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isDestroyed()) {
        mainWindow.webContents.send('backup:request-periodic', { trigger: 'suspend' });
      }
    });
    powerMonitor.on('shutdown', (event) => {
      if (allowImmediateClose) return;
      if (event && typeof event.preventDefault === 'function') {
        event.preventDefault();
      }
      runGuaranteedShutdownBackup('shutdown').finally(() => {
        stopEmbeddedServer();
        allowImmediateClose = true;
        app.quit();
      });
    });
  } catch {
    // Ignore on platforms where powerMonitor events are unsupported
  }

  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  stopEmbeddedServer();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
