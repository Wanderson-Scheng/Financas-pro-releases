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
  // Rótulos do menu seguem o idioma do sistema (evita idiomas misturados)
  const _loc = (app.getLocale() || 'en').toLowerCase();
  const M = (pt, en, es) => (_loc.startsWith('pt') ? pt : _loc.startsWith('es') ? es : en);

  const template = [
    ...(isMac ? [{
      label: app.name,
      submenu: [
        { role: 'about', label: M('Sobre o GuiaFin', 'About GuiaFin', 'Acerca de GuiaFin') },
        { type: 'separator' },
        ...(!isMAS ? [{
          label: M('Verificar Atualizações...', 'Check for Updates...', 'Buscar Actualizaciones...'),
          click: () => autoUpdater.checkForUpdates().catch((err) => {
            log.error('Manual update check failed:', err.message);
            safeSend('update-error', { message: err.message });
          }),
        }] : []),
        { type: 'separator' },
        { role: 'services', label: M('Serviços', 'Services', 'Servicios') },
        { type: 'separator' },
        { role: 'hide', label: M('Ocultar GuiaFin', 'Hide GuiaFin', 'Ocultar GuiaFin') },
        { role: 'hideOthers', label: M('Ocultar Outros', 'Hide Others', 'Ocultar Otros') },
        { role: 'unhide', label: M('Mostrar Tudo', 'Show All', 'Mostrar Todo') },
        { type: 'separator' },
        { role: 'quit', label: M('Sair do GuiaFin', 'Quit GuiaFin', 'Salir de GuiaFin') },
      ],
    }] : []),
    {
      label: M('Editar', 'Edit', 'Editar'),
      submenu: [
        { role: 'undo', label: M('Desfazer', 'Undo', 'Deshacer') },
        { role: 'redo', label: M('Refazer', 'Redo', 'Rehacer') },
        { type: 'separator' },
        { role: 'cut', label: M('Cortar', 'Cut', 'Cortar') },
        { role: 'copy', label: M('Copiar', 'Copy', 'Copiar') },
        { role: 'paste', label: M('Colar', 'Paste', 'Pegar') },
        ...(isMac
          ? [{ role: 'pasteAndMatchStyle', label: M('Colar com o mesmo estilo', 'Paste and Match Style', 'Pegar con el mismo estilo') }, { role: 'delete', label: M('Apagar', 'Delete', 'Eliminar') }, { role: 'selectAll', label: M('Selecionar Tudo', 'Select All', 'Seleccionar Todo') }]
          : [{ role: 'delete', label: M('Apagar', 'Delete', 'Eliminar') }, { type: 'separator' }, { role: 'selectAll', label: M('Selecionar Tudo', 'Select All', 'Seleccionar Todo') }]
        ),
      ],
    },
    {
      label: M('Janela', 'Window', 'Ventana'),
      submenu: [
        {
          label: M('Mostrar Janela Principal', 'Show Main Window', 'Mostrar Ventana Principal'),
          accelerator: 'CmdOrCtrl+0',
          click: () => {
            if (BrowserWindow.getAllWindows().length === 0) { createWindow(); }
            else if (win && !win.isDestroyed()) { win.show(); win.focus(); }
          },
        },
        { type: 'separator' },
        { role: 'minimize', label: M('Minimizar', 'Minimize', 'Minimizar') },
        { role: 'togglefullscreen', label: M('Ecrã Inteiro', 'Full Screen', 'Pantalla Completa') },
        ...(isMac
          ? [{ type: 'separator' }, { role: 'front', label: M('Trazer para a Frente', 'Bring All to Front', 'Traer al Frente') }]
          : [{ role: 'close', label: M('Fechar', 'Close', 'Cerrar') }]
        ),
        { type: 'separator' },
        { role: 'reload', label: M('Recarregar App', 'Reload App', 'Recargar App') },
      ],
    },
    {
      label: M('Ajuda', 'Help', 'Ayuda'),
      submenu: [
        ...(!isMAS ? [{
          label: M('Verificar Atualizações...', 'Check for Updates...', 'Buscar Actualizaciones...'),
          click: () => {
            safeSend('update-checking', {});
            autoUpdater.checkForUpdates().catch((err) => {
              log.error('Menu check-for-updates failed:', err.message);
              safeSend('update-error', { message: err.message });
            });
          },
        },
        { type: 'separator' }] : []),
        { role: 'about', label: M('Sobre o GuiaFin', 'About GuiaFin', 'Acerca de GuiaFin') },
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
