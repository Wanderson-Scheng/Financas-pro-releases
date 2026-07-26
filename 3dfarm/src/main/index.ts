import { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, Notification } from 'electron'
import { join } from 'path'
import { initDatabase } from './database/schema'
import * as queries from './database/queries'

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null
let db: ReturnType<typeof initDatabase>

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#060a12',
    webPreferences: {
      preload: join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    },
    show: false
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function createTray() {
  const icon = nativeImage.createEmpty()
  tray = new Tray(icon)
  tray.setToolTip('3DFarm — Gestor de Impressoras 3D')

  const contextMenu = Menu.buildFromTemplate([
    { label: '3DFarm', enabled: false },
    { type: 'separator' },
    { label: 'Abrir Dashboard', click: () => mainWindow?.show() },
    { type: 'separator' },
    { label: 'Sair', click: () => app.quit() }
  ])

  tray.setContextMenu(contextMenu)
  tray.on('click', () => mainWindow?.show())
}

function setupIPC() {
  ipcMain.handle('window:minimize', () => mainWindow?.minimize())
  ipcMain.handle('window:maximize', () => {
    if (mainWindow?.isMaximized()) mainWindow.unmaximize()
    else mainWindow?.maximize()
  })
  ipcMain.handle('window:close', () => mainWindow?.hide())

  ipcMain.handle('db:get-user', () => queries.getUser(db))
  ipcMain.handle('db:update-user', (_e, data) => queries.updateUser(db, data))
  ipcMain.handle('db:get-printers', () => queries.getPrinters(db))
  ipcMain.handle('db:add-printer', (_e, data) => queries.addPrinter(db, data))
  ipcMain.handle('db:update-printer', (_e, id, data) => queries.updatePrinter(db, id, data))
  ipcMain.handle('db:delete-printer', (_e, id) => queries.deletePrinter(db, id))
  ipcMain.handle('db:get-locations', () => queries.getLocations(db))
  ipcMain.handle('db:add-location', (_e, data) => queries.addLocation(db, data))
  ipcMain.handle('db:update-location', (_e, id, data) => queries.updateLocation(db, id, data))
  ipcMain.handle('db:delete-location', (_e, id) => queries.deleteLocation(db, id))
  ipcMain.handle('db:get-notifications', () => queries.getNotifications(db))
  ipcMain.handle('db:mark-notification-read', (_e, id) => queries.markNotificationRead(db, id))
  ipcMain.handle('db:mark-all-read', () => queries.markAllNotificationsRead(db))
  ipcMain.handle('db:get-filaments', () => queries.getFilaments(db))
  ipcMain.handle('db:add-filament', (_e, data) => queries.addFilament(db, data))
  ipcMain.handle('db:update-filament', (_e, id, data) => queries.updateFilament(db, id, data))
  ipcMain.handle('db:delete-filament', (_e, id) => queries.deleteFilament(db, id))
  ipcMain.handle('db:get-dashboard-stats', () => queries.getDashboardStats(db))
  ipcMain.handle('db:get-live-data', () => queries.getLiveData(db))
  ipcMain.handle('app:get-theme', () => {
    const user = queries.getUser(db)
    return user?.theme ?? 'dark'
  })
  ipcMain.handle('app:set-theme', (_e, theme) => {
    queries.updateUser(db, { theme })
  })
}

app.whenReady().then(() => {
  const dbPath = join(app.getPath('userData'), '3dfarm.db')
  db = initDatabase(dbPath)

  setupIPC()
  createWindow()
  createTray()

  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})
