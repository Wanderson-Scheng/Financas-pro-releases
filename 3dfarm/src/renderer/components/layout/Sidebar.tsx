import React from 'react'
import { NavLink } from 'react-router-dom'

interface SidebarProps {
  alertCount: number
  isOpen: boolean
  onToggle: () => void
}

interface NavItem {
  label: string
  path: string
  icon: React.ReactNode
  badge?: React.ReactNode
}

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

const icons = {
  layoutDashboard: (
    <Icon>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </Icon>
  ),
  monitor: (
    <Icon>
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </Icon>
  ),
  video: (
    <Icon>
      <polygon points="23 7 16 12 23 17 23 7" />
      <rect x="1" y="5" width="15" height="14" rx="2" />
    </Icon>
  ),
  printer: (
    <Icon>
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="8" />
    </Icon>
  ),
  cylinder: (
    <Icon>
      <ellipse cx="12" cy="5" rx="8" ry="3" />
      <path d="M4 5v14a8 3 0 0 0 16 0V5" />
      <ellipse cx="12" cy="19" rx="8" ry="3" />
    </Icon>
  ),
  file: (
    <Icon>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </Icon>
  ),
  list: (
    <Icon>
      <line x1="8" y1="6" x2="21" y2="6" />
      <line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" />
      <line x1="3" y1="6" x2="3.01" y2="6" />
      <line x1="3" y1="12" x2="3.01" y2="12" />
      <line x1="3" y1="18" x2="3.01" y2="18" />
    </Icon>
  ),
  calculator: (
    <Icon>
      <rect x="4" y="2" width="16" height="20" rx="2" />
      <line x1="8" y1="6" x2="16" y2="6" />
      <line x1="8" y1="10" x2="8" y2="10.01" />
      <line x1="12" y1="10" x2="12" y2="10.01" />
      <line x1="16" y1="10" x2="16" y2="10.01" />
      <line x1="8" y1="14" x2="8" y2="14.01" />
      <line x1="12" y1="14" x2="12" y2="14.01" />
      <line x1="16" y1="14" x2="16" y2="14.01" />
      <line x1="8" y1="18" x2="8" y2="18.01" />
      <line x1="12" y1="18" x2="16" y2="18" />
    </Icon>
  ),
  clock: (
    <Icon>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </Icon>
  ),
  wrench: (
    <Icon>
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
    </Icon>
  ),
  bell: (
    <Icon>
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </Icon>
  ),
  cpu: (
    <Icon>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <rect x="9" y="9" width="6" height="6" />
      <line x1="9" y1="1" x2="9" y2="4" />
      <line x1="15" y1="1" x2="15" y2="4" />
      <line x1="9" y1="20" x2="9" y2="23" />
      <line x1="15" y1="20" x2="15" y2="23" />
      <line x1="20" y1="9" x2="23" y2="9" />
      <line x1="20" y1="15" x2="23" y2="15" />
      <line x1="1" y1="9" x2="4" y2="9" />
      <line x1="1" y1="15" x2="4" y2="15" />
    </Icon>
  ),
  users: (
    <Icon>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </Icon>
  ),
  plug: (
    <Icon>
      <path d="M12 22v-5" />
      <path d="M9 8V2" />
      <path d="M15 8V2" />
      <path d="M18 8v5a6 6 0 0 1-12 0V8z" />
    </Icon>
  ),
  settings: (
    <Icon>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </Icon>
  ),
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3
      className="px-3 pt-4 pb-1 text-[11px] font-semibold uppercase tracking-wider"
      style={{ color: 'var(--text-3)' }}
    >
      {children}
    </h3>
  )
}

function LiveBadge() {
  return (
    <span className="ml-auto flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none text-red-500 bg-red-500/15">
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
      LIVE
    </span>
  )
}

function AlertBadge({ count }: { count: number }) {
  if (count <= 0) return null
  return (
    <span className="ml-auto flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1.5 text-[11px] font-bold leading-none text-white">
      {count > 99 ? '99+' : count}
    </span>
  )
}

export function Sidebar({ alertCount, isOpen, onToggle }: SidebarProps) {
  const monitoramento: NavItem[] = [
    { label: 'Visao Geral', path: '/', icon: icons.layoutDashboard },
    { label: 'Dashboard', path: '/dashboard', icon: icons.monitor },
    { label: 'Cameras', path: '/cameras', icon: icons.video, badge: <LiveBadge /> },
    { label: 'Impressoras', path: '/printers', icon: icons.printer },
  ]

  const gerenciamento: NavItem[] = [
    { label: 'Filamentos', path: '/filaments', icon: icons.cylinder },
    { label: 'Trabalhos', path: '/jobs', icon: icons.file },
    { label: 'Fila de Producao', path: '/production', icon: icons.list },
    { label: 'Calculadora', path: '/calculator', icon: icons.calculator },
    { label: 'Historico', path: '/history', icon: icons.clock },
  ]

  const manutencao: NavItem[] = [
    { label: 'Manutencao', path: '/maintenance', icon: icons.wrench },
    {
      label: 'Alertas',
      path: '/alerts',
      icon: icons.bell,
      badge: <AlertBadge count={alertCount} />,
    },
  ]

  const configuracoes: NavItem[] = [
    { label: 'Dispositivos', path: '/devices', icon: icons.cpu },
    { label: 'Utilizadores', path: '/users', icon: icons.users },
    { label: 'Integracoes', path: '/integrations', icon: icons.plug },
    { label: 'Configuracoes', path: '/settings', icon: icons.settings },
  ]

  const renderNavItems = (items: NavItem[]) =>
    items.map((item) => (
      <NavLink
        key={item.path}
        to={item.path}
        end={item.path === '/'}
        className={({ isActive }) =>
          [
            'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
            isActive ? 'sidebar-link-active' : 'sidebar-link',
          ].join(' ')
        }
        style={({ isActive }) => ({
          padding: '8px 12px',
          background: isActive ? 'var(--blue-dim)' : undefined,
          color: isActive ? 'var(--text-0)' : 'var(--text-2)',
        })}
        onMouseEnter={(e) => {
          const el = e.currentTarget
          if (!el.classList.contains('sidebar-link-active')) {
            el.style.background = 'var(--blue-dim)'
            el.style.opacity = '0.7'
          }
        }}
        onMouseLeave={(e) => {
          const el = e.currentTarget
          if (!el.classList.contains('sidebar-link-active')) {
            el.style.background = ''
            el.style.opacity = ''
          }
        }}
      >
        <span className="flex-shrink-0">{item.icon}</span>
        <span className="truncate">{item.label}</span>
        {item.badge}
      </NavLink>
    ))

  return (
    <>
      {/* Overlay for mobile when sidebar is open */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          style={{ top: '48px' }}
          onClick={onToggle}
        />
      )}

      <aside
        className="sidebar-container fixed left-0 z-40 flex flex-col"
        style={{
          top: '48px',
          width: '260px',
          height: 'calc(100vh - 48px)',
          background: 'var(--bg-1)',
          borderRight: '1px solid var(--border)',
          transform: isOpen ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 0.2s ease-in-out',
        }}
      >
        {/* Scrollable nav area */}
        <nav
          className="flex-1 overflow-y-auto px-2 py-2"
          style={{
            scrollbarWidth: 'thin',
            scrollbarColor: 'var(--border) transparent',
          }}
        >
          <SectionTitle>Monitoramento</SectionTitle>
          <div className="flex flex-col gap-0.5">{renderNavItems(monitoramento)}</div>

          <SectionTitle>Gerenciamento</SectionTitle>
          <div className="flex flex-col gap-0.5">{renderNavItems(gerenciamento)}</div>

          <SectionTitle>Manutencao</SectionTitle>
          <div className="flex flex-col gap-0.5">{renderNavItems(manutencao)}</div>

          <SectionTitle>Configuracoes</SectionTitle>
          <div className="flex flex-col gap-0.5">{renderNavItems(configuracoes)}</div>
        </nav>

        {/* Footer */}
        <div
          className="flex flex-col items-center gap-1 border-t px-4 py-3 text-center text-[11px]"
          style={{
            borderColor: 'var(--border)',
            color: 'var(--text-3)',
          }}
        >
          <span className="font-semibold">3DFarm v1.0</span>
          <span>&copy; 2025 Todos os direitos reservados</span>
        </div>
      </aside>
    </>
  )
}
