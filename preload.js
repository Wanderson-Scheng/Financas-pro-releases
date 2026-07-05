const { contextBridge, ipcRenderer } = require('electron');

// Get version safely — ipcRenderer.sendSync is synchronous and doesn't depend on package.json path
let _version = '1.1.28';
try { _version = require('./package.json').version; } catch (_) {}

contextBridge.exposeInMainWorld('fpApp', {
  platform: process.platform,
  version: _version,
  onUpdateChecking:     (cb) => ipcRenderer.on('update-checking',     (_, d) => cb(d)),
  onUpdateAvailable:    (cb) => ipcRenderer.on('update-available',    (_, d) => cb(d)),
  onUpdateNotAvailable: (cb) => ipcRenderer.on('update-not-available',(_, d) => cb(d)),
  onUpdateProgress:     (cb) => ipcRenderer.on('update-progress',     (_, d) => cb(d)),
  onUpdateDownloaded:   (cb) => ipcRenderer.on('update-downloaded',   (_, d) => cb(d)),
  onUpdateError:        (cb) => ipcRenderer.on('update-error',        (_, d) => cb(d)),
  installUpdate:    () => ipcRenderer.send('install-update'),
  checkForUpdates:  () => ipcRenderer.send('check-for-updates'),
});
