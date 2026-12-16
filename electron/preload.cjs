const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopApp', {
  appName: 'MY SMART SCHOOL',
  isElectron: true,
  offlineOnly: false,
  onlineFirst: true,
  platform: process.platform,
  version: '1.0.0',
  getSystemPaths: () => ipcRenderer.invoke('update:getPaths'),
  selectUpdateFile: (kind) => ipcRenderer.invoke('update:selectFile', kind),
  readApprovedUpdateFile: () => ipcRenderer.invoke('update:readApprovedFile'),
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
