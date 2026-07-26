export type PrinterState = 'printing' | 'idle' | 'paused' | 'error' | 'offline' | 'finished'
export type LocationType = 'farm' | 'room' | 'shelf' | 'position'
export type UserRole = 'admin' | 'supervisor' | 'operator' | 'viewer'
export type NotificationType = 'print_complete' | 'error' | 'offline' | 'paused' | 'maintenance' | 'low_stock' | 'ai_detection'
export type DriverType = 'bambu_lab' | 'moonraker' | 'octoprint' | 'prusa' | 'generic'
export type ThemeMode = 'dark' | 'light' | 'system'

export interface User {
  id: string
  name: string
  email: string
  avatar_path: string | null
  role: UserRole
  theme: ThemeMode
  language: string
  created_at: string
}

export interface Printer {
  id: string
  name: string
  brand: string
  model: string
  serial: string | null
  ip_address: string
  port: number | null
  access_code: string | null
  api_key: string | null
  has_camera: boolean
  camera_url: string | null
  driver_type: DriverType
  location_id: string | null
  notes: string | null
  status: PrinterState
  created_at: string
  updated_at: string
}

export interface PrinterLiveData {
  printer_id: string
  state: PrinterState
  progress: number
  file_name: string | null
  time_elapsed: number
  time_remaining: number
  hotend_temp: number
  bed_temp: number
  chamber_temp: number | null
  material: string | null
  filament_used: number
  error_message: string | null
  thumbnail: string | null
}

export interface Location {
  id: string
  name: string
  type: LocationType
  parent_id: string | null
  icon: string | null
  color: string | null
  order_index: number
  created_at: string
  children?: Location[]
  printers?: Printer[]
}

export interface Notification {
  id: string
  type: NotificationType
  title: string
  message: string | null
  printer_id: string | null
  read: boolean
  created_at: string
}

export interface Filament {
  id: string
  brand: string
  material: string
  color_name: string | null
  color_hex: string | null
  diameter: number
  weight_initial: number
  weight_remaining: number
  price: number | null
  purchase_date: string | null
  location_id: string | null
  lot: string | null
  spool_id: string | null
  low_stock_threshold: number
  notes: string | null
  created_at: string
  updated_at: string
}

export interface PrintJob {
  id: string
  printer_id: string
  file_name: string | null
  status: 'printing' | 'completed' | 'failed' | 'cancelled'
  progress: number
  time_elapsed: number
  time_remaining: number
  filament_used: number
  filament_id: string | null
  started_at: string | null
  finished_at: string | null
  thumbnail: string | null
}

export interface DashboardStats {
  total_printers: number
  printing: number
  paused: number
  errors: number
  offline: number
  idle: number
  finished: number
  prints_today: number
  prints_completed_today: number
  avg_time_remaining: number
  success_rate: number
}

export interface IpcChannels {
  'db:get-user': () => User | null
  'db:update-user': (user: Partial<User>) => void
  'db:get-printers': () => Printer[]
  'db:add-printer': (printer: Omit<Printer, 'id' | 'created_at' | 'updated_at'>) => Printer
  'db:update-printer': (id: string, data: Partial<Printer>) => void
  'db:delete-printer': (id: string) => void
  'db:get-locations': () => Location[]
  'db:add-location': (location: Omit<Location, 'id' | 'created_at'>) => Location
  'db:update-location': (id: string, data: Partial<Location>) => void
  'db:delete-location': (id: string) => void
  'db:get-notifications': () => Notification[]
  'db:mark-notification-read': (id: string) => void
  'db:mark-all-read': () => void
  'db:get-filaments': () => Filament[]
  'db:add-filament': (filament: Omit<Filament, 'id' | 'created_at' | 'updated_at'>) => Filament
  'db:update-filament': (id: string, data: Partial<Filament>) => void
  'db:delete-filament': (id: string) => void
  'db:get-dashboard-stats': () => DashboardStats
  'db:get-live-data': () => PrinterLiveData[]
  'app:get-theme': () => ThemeMode
  'app:set-theme': (theme: ThemeMode) => void
  'window:minimize': () => void
  'window:maximize': () => void
  'window:close': () => void
}
