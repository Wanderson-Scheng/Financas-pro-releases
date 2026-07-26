import { create } from 'zustand'
import type { User, Printer, Location, Notification, Filament, PrinterLiveData, DashboardStats, ThemeMode } from '../../shared/types'

const api = () => window.api

interface AppState {
  user: User | null
  printers: Printer[]
  locations: Location[]
  notifications: Notification[]
  filaments: Filament[]
  liveData: PrinterLiveData[]
  stats: DashboardStats | null
  theme: ThemeMode
  sidebarOpen: boolean

  loadUser: () => Promise<void>
  updateUser: (data: Partial<User>) => Promise<void>
  loadPrinters: () => Promise<void>
  addPrinter: (data: Omit<Printer, 'id' | 'created_at' | 'updated_at' | 'status'>) => Promise<Printer>
  updatePrinter: (id: string, data: Partial<Printer>) => Promise<void>
  deletePrinter: (id: string) => Promise<void>
  loadLocations: () => Promise<void>
  addLocation: (data: { name: string; type: string; parent_id: string | null }) => Promise<Location>
  deleteLocation: (id: string) => Promise<void>
  loadNotifications: () => Promise<void>
  markNotificationRead: (id: string) => Promise<void>
  markAllRead: () => Promise<void>
  loadFilaments: () => Promise<void>
  addFilament: (data: Omit<Filament, 'id' | 'created_at' | 'updated_at'>) => Promise<Filament>
  deleteFilament: (id: string) => Promise<void>
  loadLiveData: () => Promise<void>
  loadStats: () => Promise<void>
  setTheme: (theme: ThemeMode) => Promise<void>
  toggleSidebar: () => void
  loadAll: () => Promise<void>
}

export const useAppStore = create<AppState>((set, get) => ({
  user: null,
  printers: [],
  locations: [],
  notifications: [],
  filaments: [],
  liveData: [],
  stats: null,
  theme: 'dark',
  sidebarOpen: true,

  loadUser: async () => {
    const user = await api().invoke('db:get-user') as User | null
    set({ user })
    if (user?.theme) {
      document.documentElement.setAttribute('data-theme', user.theme === 'system' ? 'dark' : user.theme)
      set({ theme: user.theme })
    }
  },

  updateUser: async (data) => {
    await api().invoke('db:update-user', data)
    await get().loadUser()
  },

  loadPrinters: async () => {
    const printers = await api().invoke('db:get-printers') as Printer[]
    set({ printers })
  },

  addPrinter: async (data) => {
    const printer = await api().invoke('db:add-printer', data) as Printer
    await get().loadPrinters()
    await get().loadStats()
    return printer
  },

  updatePrinter: async (id, data) => {
    await api().invoke('db:update-printer', id, data)
    await get().loadPrinters()
  },

  deletePrinter: async (id) => {
    await api().invoke('db:delete-printer', id)
    await get().loadPrinters()
    await get().loadStats()
  },

  loadLocations: async () => {
    const locations = await api().invoke('db:get-locations') as Location[]
    set({ locations })
  },

  addLocation: async (data) => {
    const location = await api().invoke('db:add-location', data) as Location
    await get().loadLocations()
    return location
  },

  deleteLocation: async (id) => {
    await api().invoke('db:delete-location', id)
    await get().loadLocations()
  },

  loadNotifications: async () => {
    const notifications = await api().invoke('db:get-notifications') as Notification[]
    set({ notifications })
  },

  markNotificationRead: async (id) => {
    await api().invoke('db:mark-notification-read', id)
    await get().loadNotifications()
  },

  markAllRead: async () => {
    await api().invoke('db:mark-all-read')
    await get().loadNotifications()
  },

  loadFilaments: async () => {
    const filaments = await api().invoke('db:get-filaments') as Filament[]
    set({ filaments })
  },

  addFilament: async (data) => {
    const filament = await api().invoke('db:add-filament', data) as Filament
    await get().loadFilaments()
    return filament
  },

  deleteFilament: async (id) => {
    await api().invoke('db:delete-filament', id)
    await get().loadFilaments()
  },

  loadLiveData: async () => {
    const liveData = await api().invoke('db:get-live-data') as PrinterLiveData[]
    set({ liveData })
  },

  loadStats: async () => {
    const stats = await api().invoke('db:get-dashboard-stats') as DashboardStats
    set({ stats })
  },

  setTheme: async (theme) => {
    const resolved = theme === 'system'
      ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      : theme
    document.documentElement.setAttribute('data-theme', resolved)
    await api().invoke('app:set-theme', theme)
    set({ theme })
  },

  toggleSidebar: () => set(s => ({ sidebarOpen: !s.sidebarOpen })),

  loadAll: async () => {
    await Promise.all([
      get().loadUser(),
      get().loadPrinters(),
      get().loadLocations(),
      get().loadNotifications(),
      get().loadFilaments(),
      get().loadLiveData(),
      get().loadStats()
    ])
  }
}))
