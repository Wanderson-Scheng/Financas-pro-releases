const { app, BrowserWindow, Menu, ipcMain } = require('electron');
const path = require('path');

const isMAS = process.mas === true || process.windowsStore === true;
let autoUpdater = null;
if (!isMAS) {
  autoUpdater = require('electron-updater').autoUpdater;
}

// ── APP SETUP ──────────────────────────────────────────────────
app.setName('GuiaFin');

// MAS sandbox uses default userData; standalone uses Documents/GuiaFin/
if (!isMAS) {
  app.setPath('userData', path.join(app.getPath('documents'), 'GuiaFin'));
}

// ── LOGGER (no external dependency) ───────────────────────────
const fs = require('fs');
const logFile = isMAS
  ? path.join(app.getPath('userData'), 'updater.log')
  : path.join(app.getPath('documents'), 'GuiaFin', 'updater.log');
const log = {
  _write(level, args) {
    try {
      const line = `[${new Date().toISOString()}] [${level}] ${args.join(' ')}\n`;
      fs.mkdirSync(path.dirname(logFile), { recursive: true });
      fs.appendFileSync(logFile, line);
    } catch (_) {}
  },
  info:  (...a) => log._write('INFO',  a),
  warn:  (...a) => log._write('WARN',  a),
  error: (...a) => log._write('ERROR', a),
};

// ── AUTO UPDATER CONFIG ────────────────────────────────────────
if (autoUpdater) {
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = false;
  autoUpdater.logger = null;
}

let win;

// Safe IPC send — guards against "Object has been destroyed" when window closes during download
function safeSend(channel, data) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, data);
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 640,
    title: 'GuiaFin',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      devTools: !app.isPackaged,
      preload: path.join(__dirname, 'preload.js'),
    },
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#0f172a',
    show: false,
  });

  win.loadFile(path.join(__dirname, 'index.html'));

  win.once('ready-to-show', () => {
    win.show();
    win.focus();
    // Set correct version in About panel after app is ready
    app.setAboutPanelOptions({
      applicationName: 'GuiaFin',
      applicationVersion: app.getVersion(),
      version: '',
      copyright: `© ${new Date().getFullYear()} GuiaFin`,
    });
    // Check for updates 3s after window opens (production only, not MAS)
    if (app.isPackaged && autoUpdater) {
      setTimeout(() => autoUpdater.checkForUpdates().catch((err) => {
        log.error('checkForUpdates failed:', err.message);
        safeSend('update-error', { message: err.message });
      }), 3000);
    }
  });

  // Null out win reference so safeSend stops trying after close
  win.on('closed', () => { win = null; });

  win.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    log.error(`Page failed to load: [${errorCode}] ${errorDescription}`);
    if (win && !win.isDestroyed()) win.show();
  });

  // ── MENU ──────────────────────────────────────────────────────
  const isMac = process.platform === 'darwin';

  const template = [
    ...(isMac ? [{
      label: app.name,
      submenu: [
        { role: 'about', label: 'Sobre o GuiaFin' },
        { type: 'separator' },
        ...(!isMAS ? [{
          label: 'Verificar Atualizações...',
          click: () => autoUpdater.checkForUpdates().catch((err) => {
            log.error('Manual update check failed:', err.message);
            safeSend('update-error', { message: err.message });
          }),
        }] : []),
        { type: 'separator' },
        { role: 'services', label: 'Serviços' },
        { type: 'separator' },
        { role: 'hide', label: 'Ocultar GuiaFin' },
        { role: 'hideOthers', label: 'Ocultar Outros' },
        { role: 'unhide', label: 'Mostrar Tudo' },
        { type: 'separator' },
        { role: 'quit', label: 'Sair do GuiaFin' },
      ],
    }] : []),
    {
      label: 'Editar',
      submenu: [
        { role: 'undo', label: 'Desfazer' },
        { role: 'redo', label: 'Refazer' },
        { type: 'separator' },
        { role: 'cut', label: 'Cortar' },
        { role: 'copy', label: 'Copiar' },
        { role: 'paste', label: 'Colar' },
        ...(isMac
          ? [{ role: 'pasteAndMatchStyle', label: 'Colar com o mesmo estilo' }, { role: 'delete', label: 'Apagar' }, { role: 'selectAll', label: 'Selecionar Tudo' }]
          : [{ role: 'delete', label: 'Apagar' }, { type: 'separator' }, { role: 'selectAll', label: 'Selecionar Tudo' }]
        ),
      ],
    },
    {
      label: 'Janela',
      submenu: [
        { role: 'minimize', label: 'Minimizar' },
        { role: 'togglefullscreen', label: 'Ecrã Inteiro' },
        ...(isMac
          ? [{ type: 'separator' }, { role: 'front', label: 'Trazer para a Frente' }]
          : [{ role: 'close', label: 'Fechar' }]
        ),
        { type: 'separator' },
        { role: 'reload', label: 'Recarregar App' },
      ],
    },
    {
      label: 'Ajuda',
      submenu: [
        ...(!isMAS ? [{
          label: 'Verificar Atualizações...',
          click: () => {
            safeSend('update-checking', {});
            autoUpdater.checkForUpdates().catch((err) => {
              log.error('Menu check-for-updates failed:', err.message);
              safeSend('update-error', { message: err.message });
            });
          },
        },
        { type: 'separator' }] : []),
        { role: 'about', label: 'Sobre o GuiaFin' },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// ── AUTO UPDATER EVENTS ────────────────────────────────────────
if (autoUpdater) {
  autoUpdater.on('update-available', (info) => {
    log.info('Update available:', info.version);
    safeSend('update-available', { version: info.version });
  });

  autoUpdater.on('update-not-available', (info) => {
    log.info('No update available. Current version is latest:', info.version);
    safeSend('update-not-available', {});
  });

  autoUpdater.on('error', (err) => {
    log.error('AutoUpdater error:', err.message);
    safeSend('update-error', { message: err.message });
  });

  autoUpdater.on('download-progress', (progress) => {
    log.info(`Download progress: ${Math.round(progress.percent)}%`);
    safeSend('update-progress', {
      percent: Math.round(progress.percent),
      speed: Math.round(progress.bytesPerSecond / 1024),
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    log.info('Update downloaded:', info.version);
    safeSend('update-downloaded', { version: info.version });
  });
}

// ── IPC HANDLERS ──────────────────────────────────────────────
// Validate that IPC messages come only from our local renderer
function isLocalSender(event) {
  const url = event.senderFrame && event.senderFrame.url;
  return url && (url.startsWith('file://') || url.startsWith('app://'));
}

ipcMain.on('install-update', (event) => {
  if (!isLocalSender(event) || !autoUpdater) return;
  autoUpdater.quitAndInstall(true, true);
});

ipcMain.on('check-for-updates', (event) => {
  if (!isLocalSender(event) || !autoUpdater) return;
  autoUpdater.checkForUpdates().catch((err) => {
    log.error('Manual check-for-updates failed:', err.message);
    safeSend('update-error', { message: err.message });
  });
});

// ── APP LIFECYCLE ──────────────────────────────────────────────
app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
