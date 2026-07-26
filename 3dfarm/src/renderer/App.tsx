import { useEffect, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAppStore } from './stores/appStore'
import { Titlebar } from './components/layout/Titlebar'
import { Sidebar } from './components/layout/Sidebar'
import { DashboardPage } from './pages/DashboardPage'
import { PrintersPage } from './pages/PrintersPage'
import { CamerasPage } from './pages/CamerasPage'
import { FilamentsPage } from './pages/FilamentsPage'
import { SettingsPage } from './pages/SettingsPage'
import { PlaceholderPage } from './pages/PlaceholderPage'

export function App() {
  const { loadAll, user, notifications, sidebarOpen, toggleSidebar } = useAppStore()
  const [loading, setLoading] = useState(true)
  const [showNotifications, setShowNotifications] = useState(false)

  useEffect(() => {
    loadAll().then(() => setLoading(false))
  }, [])

  const unreadCount = notifications.filter(n => !n.read).length

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center" style={{ background: 'var(--bg-0)' }}>
        <div className="text-center">
          <div className="w-12 h-12 rounded-xl mx-auto mb-4 flex items-center justify-center" style={{ background: 'var(--blue-dim)' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--blue)' }}>
              <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/>
            </svg>
          </div>
          <p className="text-sm font-medium" style={{ color: 'var(--text-1)' }}>A carregar 3DFarm...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col" style={{ background: 'var(--bg-0)' }}>
      <Titlebar
        userName={user?.name ?? 'Utilizador'}
        unreadCount={unreadCount}
        onNotificationClick={() => setShowNotifications(!showNotifications)}
        onSearchChange={() => {}}
      />

      <div className="flex flex-1 overflow-hidden" style={{ marginTop: '48px' }}>
        <Sidebar
          alertCount={unreadCount}
          isOpen={sidebarOpen}
          onToggle={toggleSidebar}
        />

        <main className="flex-1 overflow-hidden" style={{ marginLeft: sidebarOpen ? '260px' : '0', transition: 'margin-left 0.2s' }}>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/cameras" element={<CamerasPage />} />
            <Route path="/printers" element={<PrintersPage />} />
            <Route path="/filaments" element={<FilamentsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/jobs" element={<PlaceholderPage title="Trabalhos" description="Visualize e gira todos os trabalhos de impressao ativos e concluidos." phase="Fase 7 — Producao" />} />
            <Route path="/production" element={<PlaceholderPage title="Fila de Producao" description="Gira pedidos de clientes, atribua trabalhos a impressoras e acompanhe prazos." phase="Fase 7 — Producao" />} />
            <Route path="/calculator" element={<PlaceholderPage title="Calculadora" description="Calcule custos de impressao, precos recomendados e margens de lucro." phase="Fase 4 — Calculadora" />} />
            <Route path="/history" element={<PlaceholderPage title="Historico" description="Consulte o historico completo de impressoes, sucesso e falhas por impressora." phase="Fase 5 — Historico" />} />
            <Route path="/maintenance" element={<PlaceholderPage title="Manutencao" description="Configure planos de manutencao preventiva e registe intervencoes." phase="Fase 6 — Manutencao" />} />
            <Route path="/alerts" element={<PlaceholderPage title="Alertas" description="Centro de notificacoes e alertas do sistema." phase="Fase 1 — MVP" />} />
            <Route path="/devices" element={<PlaceholderPage title="Dispositivos" description="Gira dispositivos de rede e integracao com fabricantes." phase="Fase 12 — Integracoes" />} />
            <Route path="/users" element={<PlaceholderPage title="Utilizadores" description="Gira perfis e permissoes de utilizadores da plataforma." phase="Fase 11 — Multi-utilizador" />} />
            <Route path="/integrations" element={<PlaceholderPage title="Integracoes" description="Configure drivers de comunicacao com cada fabricante de impressoras." phase="Fase 12 — Integracoes" />} />
          </Routes>
        </main>
      </div>

      {showNotifications && <NotificationPanel onClose={() => setShowNotifications(false)} />}
    </div>
  )
}

function NotificationPanel({ onClose }: { onClose: () => void }) {
  const { notifications, markNotificationRead, markAllRead } = useAppStore()

  const typeIcon: Record<string, { color: string; icon: string }> = {
    error: { color: 'var(--red)', icon: '!' },
    offline: { color: 'var(--text-3)', icon: '~' },
    print_complete: { color: 'var(--emerald)', icon: '✓' },
    paused: { color: 'var(--amber)', icon: '||' },
    maintenance: { color: 'var(--purple)', icon: '⚙' },
    low_stock: { color: 'var(--amber)', icon: '▼' },
  }

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="fixed top-12 right-4 z-50 w-96 max-h-[70vh] rounded-xl overflow-hidden shadow-2xl" style={{ background: 'var(--bg-2)', border: '1px solid var(--border)' }}>
        <div className="flex items-center justify-between p-4" style={{ borderBottom: '1px solid var(--border)' }}>
          <h3 className="font-semibold text-sm" style={{ color: 'var(--text-0)' }}>Notificacoes</h3>
          <button onClick={() => markAllRead()} className="text-xs" style={{ color: 'var(--blue)' }}>Marcar todas como lidas</button>
        </div>
        <div className="overflow-y-auto max-h-[60vh]">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-sm" style={{ color: 'var(--text-2)' }}>Sem notificacoes</div>
          ) : (
            notifications.map(n => {
              const cfg = typeIcon[n.type] ?? typeIcon.error
              return (
                <div
                  key={n.id}
                  className={`p-4 flex gap-3 cursor-pointer hover:bg-[var(--bg-hover)] ${!n.read ? 'bg-[var(--blue-dim)]' : ''}`}
                  style={{ borderBottom: '1px solid var(--border)' }}
                  onClick={() => markNotificationRead(n.id)}
                >
                  <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold" style={{ background: `${cfg.color}20`, color: cfg.color }}>
                    {cfg.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: 'var(--text-0)' }}>{n.title}</p>
                    {n.message && <p className="text-xs mt-0.5 line-clamp-2" style={{ color: 'var(--text-2)' }}>{n.message}</p>}
                    <p className="text-xs mt-1" style={{ color: 'var(--text-3)' }}>
                      {new Date(n.created_at).toLocaleString('pt-PT', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' })}
                    </p>
                  </div>
                  {!n.read && <div className="w-2 h-2 rounded-full mt-2 flex-shrink-0" style={{ background: 'var(--blue)' }} />}
                </div>
              )
            })
          )}
        </div>
      </div>
    </>
  )
}
