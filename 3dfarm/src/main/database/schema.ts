import Database from 'better-sqlite3'
import { v4 as uuid } from 'uuid'

export function initDatabase(dbPath: string): Database.Database {
  const db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL DEFAULT 'Administrador',
      email TEXT DEFAULT '',
      avatar_path TEXT,
      role TEXT NOT NULL DEFAULT 'admin' CHECK(role IN ('admin','supervisor','operator','viewer')),
      theme TEXT NOT NULL DEFAULT 'dark' CHECK(theme IN ('dark','light','system')),
      language TEXT NOT NULL DEFAULT 'pt',
      onboarding_done INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS locations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('farm','room','shelf','position')),
      parent_id TEXT REFERENCES locations(id) ON DELETE CASCADE,
      icon TEXT,
      color TEXT,
      order_index INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS printers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      brand TEXT NOT NULL,
      model TEXT NOT NULL,
      serial TEXT,
      ip_address TEXT NOT NULL,
      port INTEGER,
      access_code TEXT,
      api_key TEXT,
      has_camera INTEGER NOT NULL DEFAULT 0,
      camera_url TEXT,
      driver_type TEXT NOT NULL CHECK(driver_type IN ('bambu_lab','moonraker','octoprint','prusa','generic')),
      location_id TEXT REFERENCES locations(id) ON DELETE SET NULL,
      notes TEXT,
      status TEXT NOT NULL DEFAULT 'offline',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS printer_live_data (
      printer_id TEXT PRIMARY KEY REFERENCES printers(id) ON DELETE CASCADE,
      state TEXT NOT NULL DEFAULT 'offline',
      progress REAL NOT NULL DEFAULT 0,
      file_name TEXT,
      time_elapsed INTEGER NOT NULL DEFAULT 0,
      time_remaining INTEGER NOT NULL DEFAULT 0,
      hotend_temp REAL NOT NULL DEFAULT 0,
      bed_temp REAL NOT NULL DEFAULT 0,
      chamber_temp REAL,
      material TEXT,
      filament_used REAL NOT NULL DEFAULT 0,
      error_message TEXT,
      thumbnail TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT,
      printer_id TEXT REFERENCES printers(id) ON DELETE CASCADE,
      read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS filaments (
      id TEXT PRIMARY KEY,
      brand TEXT NOT NULL,
      material TEXT NOT NULL,
      color_name TEXT,
      color_hex TEXT,
      diameter REAL NOT NULL DEFAULT 1.75,
      weight_initial REAL NOT NULL DEFAULT 1000,
      weight_remaining REAL NOT NULL DEFAULT 1000,
      price REAL,
      purchase_date TEXT,
      location_id TEXT REFERENCES locations(id) ON DELETE SET NULL,
      lot TEXT,
      spool_id TEXT,
      low_stock_threshold REAL NOT NULL DEFAULT 100,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS print_jobs (
      id TEXT PRIMARY KEY,
      printer_id TEXT NOT NULL REFERENCES printers(id) ON DELETE CASCADE,
      file_name TEXT,
      status TEXT NOT NULL DEFAULT 'printing',
      progress REAL NOT NULL DEFAULT 0,
      time_elapsed INTEGER NOT NULL DEFAULT 0,
      time_remaining INTEGER NOT NULL DEFAULT 0,
      filament_used REAL NOT NULL DEFAULT 0,
      filament_id TEXT REFERENCES filaments(id) ON DELETE SET NULL,
      started_at TEXT,
      finished_at TEXT,
      thumbnail TEXT
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `)

  const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }
  if (userCount.c === 0) {
    seedDatabase(db)
  }

  return db
}

function seedDatabase(db: Database.Database) {
  const userId = uuid()
  db.prepare(`INSERT INTO users (id, name, email, role, theme) VALUES (?, ?, ?, ?, ?)`).run(
    userId, 'Wanderson Scheng', 'wanderson@3dfarm.local', 'admin', 'dark'
  )

  const farmId = uuid()
  const room1Id = uuid()
  const room2Id = uuid()
  const shelfA1 = uuid()
  const shelfA2 = uuid()
  const shelfB1 = uuid()
  const shelfB2 = uuid()

  const locStmt = db.prepare('INSERT INTO locations (id, name, type, parent_id, order_index) VALUES (?, ?, ?, ?, ?)')
  locStmt.run(farmId, 'Minha Farm', 'farm', null, 0)
  locStmt.run(room1Id, 'Sala 1', 'room', farmId, 0)
  locStmt.run(room2Id, 'Sala 2', 'room', farmId, 1)
  locStmt.run(shelfA1, 'Prateleira A', 'shelf', room1Id, 0)
  locStmt.run(shelfA2, 'Prateleira B', 'shelf', room1Id, 1)
  locStmt.run(shelfB1, 'Prateleira A', 'shelf', room2Id, 0)
  locStmt.run(shelfB2, 'Prateleira B', 'shelf', room2Id, 1)

  const printers = [
    { name: 'A1 - Bambu P1S', brand: 'Bambu Lab', model: 'P1S', ip: '192.168.1.50', driver: 'bambu_lab', loc: shelfA1, status: 'printing', camera: true },
    { name: 'A2 - Bambu X1C', brand: 'Bambu Lab', model: 'X1C', ip: '192.168.1.51', driver: 'bambu_lab', loc: shelfA1, status: 'printing', camera: true },
    { name: 'A3 - Prusa MK4', brand: 'Prusa', model: 'MK4', ip: '192.168.1.52', driver: 'prusa', loc: shelfA2, status: 'paused', camera: true },
    { name: 'A4 - Creality K1', brand: 'Creality', model: 'K1', ip: '192.168.1.53', driver: 'moonraker', loc: shelfA2, status: 'error', camera: false },
    { name: 'B1 - Elegoo Neptune 4', brand: 'Elegoo', model: 'Neptune 4', ip: '192.168.1.60', driver: 'moonraker', loc: shelfB1, status: 'printing', camera: true },
    { name: 'B2 - Bambu P1P', brand: 'Bambu Lab', model: 'P1P', ip: '192.168.1.61', driver: 'bambu_lab', loc: shelfB1, status: 'printing', camera: true },
    { name: 'B3 - Anycubic Kobra 2', brand: 'Anycubic', model: 'Kobra 2', ip: '192.168.1.62', driver: 'generic', loc: shelfB2, status: 'offline', camera: false },
    { name: 'B4 - Prusa MINI+', brand: 'Prusa', model: 'MINI+', ip: '192.168.1.63', driver: 'prusa', loc: shelfB2, status: 'printing', camera: true },
  ]

  const pStmt = db.prepare(`INSERT INTO printers (id, name, brand, model, ip_address, driver_type, location_id, status, has_camera) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
  const liveStmt = db.prepare(`INSERT INTO printer_live_data (printer_id, state, progress, file_name, time_elapsed, time_remaining, hotend_temp, bed_temp, chamber_temp, material, filament_used, error_message) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)

  const liveData: [string, string, number, string | null, number, number, number, number, number | null, string | null, number, string | null][] = [
    ['', 'printing', 65, 'Suporte.stl', 4500, 8100, 210, 60, null, 'PLA', 120, null],
    ['', 'printing', 32, 'Caixa_organizador.stl', 2400, 13200, 240, 65, 42, 'PETG', 85, null],
    ['', 'paused', 80, 'Engrenagem.stl', 5400, 2700, 215, 50, null, 'PLA', 95, null],
    ['', 'error', 0, null, 0, 0, 0, 0, null, 'PLA', 0, 'Falha de extrusão — Verificar bico e filamento'],
    ['', 'printing', 12, 'Suporte_telescopio.stl', 1800, 21600, 210, 60, null, 'PLA', 60, null],
    ['', 'printing', 78, 'Vaso_moderno.stl', 4200, 4200, 210, 60, null, 'PLA', 140, null],
    ['', 'offline', 0, null, 0, 0, 0, 0, null, null, 0, null],
    ['', 'printing', 45, 'Helice_drone.stl', 3600, 7500, 230, 65, null, 'PETG', 70, null],
  ]

  printers.forEach((p, i) => {
    const id = uuid()
    pStmt.run(id, p.name, p.brand, p.model, p.ip, p.driver, p.loc, p.status, p.camera ? 1 : 0)
    liveData[i][0] = id
    liveStmt.run(...liveData[i])
  })

  const notifStmt = db.prepare('INSERT INTO notifications (id, type, title, message, printer_id, read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
  const printerIds = db.prepare('SELECT id, name FROM printers').all() as { id: string; name: string }[]

  notifStmt.run(uuid(), 'error', 'Falha de extrusão detectada', 'A4 - Creality K1 reportou falha de extrusão. Verificar bico e filamento.', printerIds[3].id, 0, new Date(Date.now() - 300000).toISOString())
  notifStmt.run(uuid(), 'offline', 'Impressora offline', 'B3 - Anycubic Kobra 2 perdeu conexão há 2 horas.', printerIds[6].id, 0, new Date(Date.now() - 7200000).toISOString())
  notifStmt.run(uuid(), 'print_complete', 'Impressão concluída com sucesso', 'A2 - Bambu X1C terminou Base_lampada.stl', printerIds[1].id, 1, new Date(Date.now() - 10800000).toISOString())

  const filStmt = db.prepare('INSERT INTO filaments (id, brand, material, color_name, color_hex, diameter, weight_initial, weight_remaining, price, low_stock_threshold) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
  filStmt.run(uuid(), 'eSUN', 'PLA+', 'Branco', '#FFFFFF', 1.75, 1000, 680, 22.99, 100)
  filStmt.run(uuid(), 'eSUN', 'PLA+', 'Preto', '#1A1A1A', 1.75, 1000, 340, 22.99, 100)
  filStmt.run(uuid(), 'Polymaker', 'PETG', 'Azul', '#2563EB', 1.75, 1000, 790, 28.50, 100)
  filStmt.run(uuid(), 'Bambu Lab', 'PLA', 'Verde', '#16A34A', 1.75, 1000, 120, 25.99, 100)
  filStmt.run(uuid(), 'Prusament', 'PETG', 'Laranja', '#EA580C', 1.75, 1000, 950, 32.00, 100)
  filStmt.run(uuid(), 'Sunlu', 'ABS', 'Vermelho', '#DC2626', 1.75, 1000, 520, 19.99, 100)
  filStmt.run(uuid(), 'eSUN', 'TPU', 'Transparente', '#E5E7EB', 1.75, 500, 380, 35.00, 50)
  filStmt.run(uuid(), 'Polymaker', 'PLA', 'Cinza', '#6B7280', 1.75, 1000, 55, 24.00, 100)
}
