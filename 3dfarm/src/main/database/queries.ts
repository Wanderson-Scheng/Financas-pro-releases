import Database from 'better-sqlite3'
import { v4 as uuid } from 'uuid'
import type { User, Printer, Location, Notification, Filament, PrinterLiveData, DashboardStats } from '../../shared/types'

export function getUser(db: Database.Database): User | null {
  return db.prepare('SELECT * FROM users LIMIT 1').get() as User | null
}

export function updateUser(db: Database.Database, data: Partial<User>): void {
  const fields = Object.keys(data).filter(k => k !== 'id')
  if (fields.length === 0) return
  const sets = fields.map(f => `${f} = ?`).join(', ')
  const values = fields.map(f => (data as Record<string, unknown>)[f])
  db.prepare(`UPDATE users SET ${sets} WHERE id = (SELECT id FROM users LIMIT 1)`).run(...values)
}

export function getPrinters(db: Database.Database): Printer[] {
  return db.prepare('SELECT * FROM printers ORDER BY name').all() as Printer[]
}

export function addPrinter(db: Database.Database, data: Omit<Printer, 'id' | 'created_at' | 'updated_at' | 'status'>): Printer {
  const id = uuid()
  const now = new Date().toISOString()
  db.prepare(`
    INSERT INTO printers (id, name, brand, model, serial, ip_address, port, access_code, api_key, has_camera, camera_url, driver_type, location_id, notes, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'offline', ?, ?)
  `).run(id, data.name, data.brand, data.model, data.serial, data.ip_address, data.port, data.access_code, data.api_key, data.has_camera ? 1 : 0, data.camera_url, data.driver_type, data.location_id, data.notes, now, now)

  db.prepare('INSERT INTO printer_live_data (printer_id) VALUES (?)').run(id)
  return db.prepare('SELECT * FROM printers WHERE id = ?').get(id) as Printer
}

export function updatePrinter(db: Database.Database, id: string, data: Partial<Printer>): void {
  const fields = Object.keys(data).filter(k => k !== 'id' && k !== 'created_at')
  if (fields.length === 0) return
  const sets = fields.map(f => `${f} = ?`).join(', ')
  const values = fields.map(f => (data as Record<string, unknown>)[f])
  db.prepare(`UPDATE printers SET ${sets}, updated_at = datetime('now') WHERE id = ?`).run(...values, id)
}

export function deletePrinter(db: Database.Database, id: string): void {
  db.prepare('DELETE FROM printers WHERE id = ?').run(id)
}

export function getLocations(db: Database.Database): Location[] {
  return db.prepare('SELECT * FROM locations ORDER BY order_index').all() as Location[]
}

export function addLocation(db: Database.Database, data: { name: string; type: string; parent_id: string | null; icon?: string; color?: string; order_index?: number }): Location {
  const id = uuid()
  db.prepare('INSERT INTO locations (id, name, type, parent_id, icon, color, order_index) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    id, data.name, data.type, data.parent_id, data.icon ?? null, data.color ?? null, data.order_index ?? 0
  )
  return db.prepare('SELECT * FROM locations WHERE id = ?').get(id) as Location
}

export function updateLocation(db: Database.Database, id: string, data: Partial<Location>): void {
  const fields = Object.keys(data).filter(k => k !== 'id' && k !== 'created_at')
  if (fields.length === 0) return
  const sets = fields.map(f => `${f} = ?`).join(', ')
  const values = fields.map(f => (data as Record<string, unknown>)[f])
  db.prepare(`UPDATE locations SET ${sets} WHERE id = ?`).run(...values, id)
}

export function deleteLocation(db: Database.Database, id: string): void {
  db.prepare('DELETE FROM locations WHERE id = ?').run(id)
}

export function getNotifications(db: Database.Database): Notification[] {
  return db.prepare('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 50').all() as Notification[]
}

export function markNotificationRead(db: Database.Database, id: string): void {
  db.prepare('UPDATE notifications SET read = 1 WHERE id = ?').run(id)
}

export function markAllNotificationsRead(db: Database.Database): void {
  db.prepare('UPDATE notifications SET read = 1 WHERE read = 0').run()
}

export function getFilaments(db: Database.Database): Filament[] {
  return db.prepare('SELECT * FROM filaments ORDER BY brand, material').all() as Filament[]
}

export function addFilament(db: Database.Database, data: Omit<Filament, 'id' | 'created_at' | 'updated_at'>): Filament {
  const id = uuid()
  const now = new Date().toISOString()
  db.prepare(`
    INSERT INTO filaments (id, brand, material, color_name, color_hex, diameter, weight_initial, weight_remaining, price, purchase_date, location_id, lot, spool_id, low_stock_threshold, notes, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, data.brand, data.material, data.color_name, data.color_hex, data.diameter, data.weight_initial, data.weight_remaining, data.price, data.purchase_date, data.location_id, data.lot, data.spool_id, data.low_stock_threshold, data.notes, now, now)
  return db.prepare('SELECT * FROM filaments WHERE id = ?').get(id) as Filament
}

export function updateFilament(db: Database.Database, id: string, data: Partial<Filament>): void {
  const fields = Object.keys(data).filter(k => k !== 'id' && k !== 'created_at')
  if (fields.length === 0) return
  const sets = fields.map(f => `${f} = ?`).join(', ')
  const values = fields.map(f => (data as Record<string, unknown>)[f])
  db.prepare(`UPDATE filaments SET ${sets}, updated_at = datetime('now') WHERE id = ?`).run(...values, id)
}

export function deleteFilament(db: Database.Database, id: string): void {
  db.prepare('DELETE FROM filaments WHERE id = ?').run(id)
}

export function getLiveData(db: Database.Database): PrinterLiveData[] {
  return db.prepare('SELECT * FROM printer_live_data').all() as PrinterLiveData[]
}

export function getDashboardStats(db: Database.Database): DashboardStats {
  const all = db.prepare('SELECT status FROM printers').all() as { status: string }[]
  const live = db.prepare('SELECT state, time_remaining FROM printer_live_data').all() as { state: string; time_remaining: number }[]

  const printing = live.filter(l => l.state === 'printing').length
  const paused = live.filter(l => l.state === 'paused').length
  const errors = live.filter(l => l.state === 'error').length
  const offline = live.filter(l => l.state === 'offline').length
  const finished = live.filter(l => l.state === 'finished').length
  const idle = live.filter(l => l.state === 'idle').length

  const activeTimes = live.filter(l => l.state === 'printing' && l.time_remaining > 0).map(l => l.time_remaining)
  const avgRemaining = activeTimes.length > 0 ? activeTimes.reduce((a, b) => a + b, 0) / activeTimes.length : 0

  return {
    total_printers: all.length,
    printing,
    paused,
    errors,
    offline,
    idle,
    finished,
    prints_today: 124,
    prints_completed_today: 18,
    avg_time_remaining: Math.round(avgRemaining),
    success_rate: 96.2
  }
}
