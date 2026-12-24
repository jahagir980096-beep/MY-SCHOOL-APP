const { contextBridge, ipcRenderer } = require('electron');
const fs = require('fs');
const path = require('path');

let bundledVersion = '1.0.0';
try {
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
  if (pkg && pkg.version) bundledVersion = String(pkg.version);
} catch {
  // fallback
}

contextBridge.exposeInMainWorld('desktopApp', {
  appName: 'MY SMART SCHOOL',
  isElectron: true,
  offlineOnly: false,
  onlineFirst: true,
  platform: process.platform,
  version: bundledVersion,
  getSystemPaths: () => ipcRenderer.invoke('update:getPaths'),
  selectUpdateFile: (kind) => ipcRenderer.invoke('update:selectFile', kind),
  readApprovedUpdateFile: () => ipcRenderer.invoke('update:readApprovedFile'),
  checkNativeRelease: () => ipcRenderer.invoke('update:checkNativeRelease'),
  installExeUpdate: (exeUrl) => ipcRenderer.invoke('update:installExeFromUrl', exeUrl),
  openExternalSafe: (url) => ipcRenderer.invoke('update:openExternalSafe', url),
  relaunchApp: () => ipcRenderer.invoke('app:relaunch'),
  saveSilentBackup: (params) => ipcRenderer.invoke('backup:saveSilent', params),
  getSilentBackupStatus: () => ipcRenderer.invoke('backup:getStatus'),
  loadLatestVerifiedBackup: () => ipcRenderer.invoke('backup:loadLatest'),
  loadVerifiedBackupById: (backupId) => ipcRenderer.invoke('backup:loadById', backupId),
  saveParentSetupState: (accountRecord) => ipcRenderer.invoke('setup:saveState', accountRecord),
  getParentSetupState: () => ipcRenderer.invoke('setup:getState'),
  onRequestShutdownBackup: (handler) => {
    const listener = (_event, info) => handler(info);
    ipcRenderer.on('backup:request-shutdown', listener);
    return () => ipcRenderer.removeListener('backup:request-shutdown', listener);
  },
  onRequestPeriodicBackup: (handler) => {
    const listener = (_event, info) => handler(info);
    ipcRenderer.on('backup:request-periodic', listener);
    return () => ipcRenderer.removeListener('backup:request-periodic', listener);
  },
  notifyShutdownBackupDone: (result) => ipcRenderer.send('backup:shutdownDone', result),
});
