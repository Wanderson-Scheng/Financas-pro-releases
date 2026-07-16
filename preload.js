const { contextBridge, ipcRenderer } = require('electron');

let _version = '1.1.32';
try { _version = require('./package.json').version; } catch (_) {}

const _isMAS = process.mas === true;

const api = {
  platform: process.platform,
  version: _version,
  isMAS: _isMAS,
};

if (!_isMAS) {
  api.onUpdateChecking     = (cb) => ipcRenderer.on('update-checking',     (_, d) => cb(d));
  api.onUpdateAvailable    = (cb) => ipcRenderer.on('update-available',    (_, d) => cb(d));
  api.onUpdateNotAvailable = (cb) => ipcRenderer.on('update-not-available',(_, d) => cb(d));
  api.onUpdateProgress     = (cb) => ipcRenderer.on('update-progress',     (_, d) => cb(d));
  api.onUpdateDownloaded   = (cb) => ipcRenderer.on('update-downloaded',   (_, d) => cb(d));
  api.onUpdateError        = (cb) => ipcRenderer.on('update-error',        (_, d) => cb(d));
  api.installUpdate        = () => ipcRenderer.send('install-update');
  api.checkForUpdates      = () => ipcRenderer.send('check-for-updates');
}

contextBridge.exposeInMainWorld('fpApp', api);
