import { useAppStore } from '../stores/appStore'
import type { PrinterState } from '../../shared/types'

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

function relativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'Agora ha pouco'
  if (minutes < 60) return `Ha ${minutes}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `Ha ${hours} hora${hours > 1 ? 's' : ''}`
  const days = Math.floor(hours / 24)
  return `Ha ${days} dia${days > 1 ? 's' : ''}`
}

const statusBadge: Record<PrinterState, string> = {
  printing: 'bg-emerald-500/20 text-emerald-400',
  paused: 'bg-amber-500/20 text-amber-400',
  error: 'bg-red-500/20 text-red-400',
  offline: 'bg-gray-500/20 text-gray-400',
  finished: 'bg-blue-500/20 text-blue-400',
  idle: 'bg-gray-500/20 text-gray-300',
}

const statusLabel: Record<PrinterState, string> = {
  printing: 'Imprimindo',
  paused: 'Pausada',
  error: 'Erro',
  offline: 'Offline',
  finished: 'Concluida',
  idle: 'Ociosa',
}

/* ── Inline SVG Icons (20x20 viewBox) ── */

function IconPrinter({ className }: { className?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M5 7V2h10v5" />
      <rect x="2" y="7" width="16" height="8" rx="1.5" />
      <path d="M5 15v3h10v-3" />
      <circle cx="15" cy="10" r="0.75" fill="currentColor" stroke="none" />
    </svg>
  )
}

function IconPlay({ className }: { className?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polygon points="6,3 17,10 6,17" fill="currentColor" stroke="none" />
    </svg>
  )
}

function IconPause({ className }: { className?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="5" y="3" width="3" height="14" rx="1" fill="currentColor" stroke="none" />
      <rect x="12" y="3" width="3" height="14" rx="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

function IconAlert({ className }: { className?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M10 2L1 18h18L10 2z" />
      <line x1="10" y1="8" x2="10" y2="12" />
      <circle cx="10" cy="15" r="0.5" fill="currentColor" stroke="none" />
    </svg>
  )
}

function IconWifiOff({ className }: { className?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M2 4l16 14" />
      <path d="M5.5 8.5a8 8 0 0 1 10.5 1" />
      <path d="M7.5 11.5a5 5 0 0 1 6 0" />
      <circle cx="10" cy="15" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

function IconLayers({ className }: { className?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polygon points="10,2 18,7 10,12 2,7" />
      <polyline points="2,13 10,18 18,13" />
      <polyline points="2,10 10,15 18,10" />
    </svg>
  )
}

function IconClock({ className }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="10" cy="10" r="8" />
      <polyline points="10,5 10,10 14,12" />
    </svg>
  )
}

function IconHotend({ className }: { className?: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M10 2v6" />
      <path d="M7 8h6v3a3 3 0 0 1-6 0V8z" />
      <path d="M10 14v4" />
    </svg>
  )
}

function IconCheck({ className }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polyline points="4,10 8,14 16,6" />
    </svg>
  )
}

function IconWarning({ className }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M10 2L1 18h18L10 2z" />
      <line x1="10" y1="8" x2="10" y2="12" />
      <circle cx="10" cy="15" r="0.5" fill="currentColor" stroke="none" />
    </svg>
  )
}

/* ── Dashboard Page ── */

export function DashboardPage() {
  const { stats, printers, liveData, notifications, filaments } = useAppStore()

  const totalPrinters = stats?.total_printers ?? printers.length

  /* Printers currently printing, sorted by time remaining */
  const printingPrinters = printers
    .filter(p => p.status === 'printing')
    .map(p => {
      const live = liveData.find(d => d.printer_id === p.id)
      return { printer: p, live }
    })
    .sort((a, b) => (a.live?.time_remaining ?? Infinity) - (b.live?.time_remaining ?? Infinity))

  /* Filament consumption by material type */
  const filamentByMaterial: Record<string, number> = {}
  for (const f of filaments) {
    const used = f.weight_initial - f.weight_remaining
    if (used > 0) {
      filamentByMaterial[f.material] = (filamentByMaterial[f.material] ?? 0) + used
    }
  }
  const materialColors: Record<string, string> = {
    PLA: 'var(--emerald)',
    PETG: 'var(--blue)',
    ABS: 'var(--amber)',
    TPU: 'var(--purple)',
  }
  const materialEntries = Object.entries(filamentByMaterial).slice(0, 4)
  const totalFilament = materialEntries.reduce((s, [, v]) => s + v, 0)

  /* Build conic-gradient for donut */
  let conicStops = ''
  let cumPercent = 0
  for (const [mat, weight] of materialEntries) {
    const pct = totalFilament > 0 ? (weight / totalFilament) * 100 : 0
    const color = materialColors[mat] ?? 'var(--text-2)'
    conicStops += `${color} ${cumPercent}% ${cumPercent + pct}%, `
    cumPercent += pct
  }
  if (cumPercent < 100) {
    conicStops += `var(--border) ${cumPercent}% 100%`
  } else {
    conicStops = conicStops.replace(/,\s*$/, '')
  }

  /* Recent notifications */
  const recentNotifications = [...notifications]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5)

  function notificationIcon(type: string) {
    if (type === 'error' || type === 'offline') {
      return <IconAlert className="text-red-400 shrink-0" />
    }
    if (type === 'paused' || type === 'low_stock' || type === 'maintenance') {
      return <IconWarning className="text-amber-400 shrink-0" />
    }
    return <IconCheck className="text-emerald-400 shrink-0" />
  }

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      {/* ── KPI Cards Row ── */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* Total de Impressoras */}
        <div className="bg-surface-2 border border-border rounded-xl p-5 shadow flex flex-col gap-2 border-l-4" style={{ borderLeftColor: 'var(--blue)' }}>
          <div className="flex items-center justify-between">
            <span className="text-txt-2 text-sm">Total de Impressoras</span>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--blue-dim)' }}>
              <IconPrinter className="text-brand-blue" />
            </div>
          </div>
          <span className="text-3xl font-bold text-txt-0">{totalPrinters}</span>
          <span className="text-xs text-emerald-400">+2 hoje</span>
        </div>

        {/* Imprimindo */}
        <div className="bg-surface-2 border border-border rounded-xl p-5 shadow flex flex-col gap-2 border-l-4" style={{ borderLeftColor: 'var(--emerald)' }}>
          <div className="flex items-center justify-between">
            <span className="text-txt-2 text-sm">Imprimindo</span>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-emerald-500/10">
              <IconPlay className="text-emerald-400" />
            </div>
          </div>
          <span className="text-3xl font-bold text-emerald-400">{stats?.printing ?? 0}</span>
          <span className="text-xs text-emerald-400">55% do total</span>
        </div>

        {/* Pausadas */}
        <div className="bg-surface-2 border border-border rounded-xl p-5 shadow flex flex-col gap-2 border-l-4" style={{ borderLeftColor: 'var(--amber)' }}>
          <div className="flex items-center justify-between">
            <span className="text-txt-2 text-sm">Pausadas</span>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-amber-500/10">
              <IconPause className="text-amber-400" />
            </div>
          </div>
          <span className="text-3xl font-bold text-amber-400">{stats?.paused ?? 0}</span>
          <span className="text-xs text-amber-400">10% do total</span>
        </div>

        {/* Erros */}
        <div className="bg-surface-2 border border-border rounded-xl p-5 shadow flex flex-col gap-2 border-l-4" style={{ borderLeftColor: 'var(--red)' }}>
          <div className="flex items-center justify-between">
            <span className="text-txt-2 text-sm">Erros</span>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-red-500/10">
              <IconAlert className="text-red-400" />
            </div>
          </div>
          <span className="text-3xl font-bold text-red-400">{stats?.errors ?? 0}</span>
          <span className="text-xs text-red-400">5% do total</span>
        </div>

        {/* Offline */}
        <div className="bg-surface-2 border border-border rounded-xl p-5 shadow flex flex-col gap-2 border-l-4" style={{ borderLeftColor: '#6b7280' }}>
          <div className="flex items-center justify-between">
            <span className="text-txt-2 text-sm">Offline</span>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-gray-500/10">
              <IconWifiOff className="text-gray-400" />
            </div>
          </div>
          <span className="text-3xl font-bold text-gray-400">{stats?.offline ?? 0}</span>
          <span className="text-xs text-gray-400">30% do total</span>
        </div>

        {/* Impressoes Hoje */}
        <div className="bg-surface-2 border border-border rounded-xl p-5 shadow flex flex-col gap-2 border-l-4" style={{ borderLeftColor: 'var(--blue)' }}>
          <div className="flex items-center justify-between">
            <span className="text-txt-2 text-sm">Impressoes Hoje</span>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--blue-dim)' }}>
              <IconLayers className="text-brand-blue" />
            </div>
          </div>
          <span className="text-3xl font-bold text-brand-blue">{stats?.prints_today ?? 0}</span>
          <span className="text-xs text-brand-blue">+18 concluidas</span>
        </div>
      </div>

      {/* ── Printer Status Grid ── */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-txt-0">Status das Impressoras</h2>
          <button className="text-sm text-brand-blue hover:underline">Ver todas</button>
        </div>

        <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
          {printers.map(printer => {
            const live = liveData.find(d => d.printer_id === printer.id)
            const state = live?.state ?? printer.status

            return (
              <div key={printer.id} className="bg-surface-2 border border-border rounded-xl p-5 shadow flex flex-col gap-3">
                {/* Header */}
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-txt-0 truncate mr-2">{printer.name}</span>
                  <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full shrink-0 ${statusBadge[state]}`}>
                    {statusLabel[state]}
                  </span>
                </div>

                {/* Printing / Paused content */}
                {(state === 'printing' || state === 'paused') && live && (
                  <>
                    {/* Progress */}
                    <div className="flex items-end gap-2">
                      <span className="text-4xl font-bold text-txt-0">{Math.round(live.progress)}%</span>
                    </div>

                    {/* Progress bar */}
                    <div className="w-full h-1.5 bg-surface-3 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${live.progress}%`,
                          background: state === 'printing' ? 'var(--emerald)' : 'var(--amber)',
                        }}
                      />
                    </div>

                    {/* File name */}
                    {live.file_name && (
                      <span className="text-xs text-txt-2 truncate">{live.file_name}</span>
                    )}

                    {/* Time remaining */}
                    {live.time_remaining > 0 && (
                      <div className="flex items-center gap-1.5 text-xs text-txt-1">
                        <IconClock className="text-txt-2" />
                        <span>{formatTime(live.time_remaining)} restantes</span>
                      </div>
                    )}

                    {/* Material info */}
                    <div className="flex items-center gap-3 text-xs text-txt-2">
                      {live.material && (
                        <span>{live.material}</span>
                      )}
                      {live.filament_used > 0 && (
                        <span>{(live.filament_used / 1000).toFixed(1)}g</span>
                      )}
                      {live.hotend_temp > 0 && (
                        <div className="flex items-center gap-0.5">
                          <IconHotend className="text-red-400" />
                          <span>{Math.round(live.hotend_temp)}°C</span>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* Error content */}
                {state === 'error' && (
                  <p className="text-sm text-red-400">
                    {live?.error_message ?? 'Erro desconhecido'}
                  </p>
                )}

                {/* Offline content */}
                {state === 'offline' && (
                  <span className="text-sm text-gray-400">
                    Ultima conexao ha algumas horas
                  </span>
                )}

                {/* Idle / Finished */}
                {(state === 'idle' || state === 'finished') && (
                  <span className="text-sm text-txt-2">
                    {state === 'finished' ? 'Impressao concluida' : 'Aguardando trabalho'}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* ── Bottom Widgets ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Consumo de Filamento (Hoje) */}
        <div className="bg-surface-2 border border-border rounded-xl p-5 shadow">
          <h3 className="text-sm font-semibold text-txt-0 mb-4">Consumo de Filamento (Hoje)</h3>

          <div className="flex items-center gap-5">
            {/* Donut chart */}
            <div className="relative w-24 h-24 shrink-0">
              <div
                className="w-full h-full rounded-full"
                style={{
                  background: `conic-gradient(${conicStops})`,
                }}
              />
              <div className="absolute inset-3 rounded-full bg-surface-2 flex items-center justify-center">
                <span className="text-xs font-bold text-txt-0">
                  {totalFilament > 0 ? (totalFilament / 1000).toFixed(2) : '0.00'} kg
                </span>
              </div>
            </div>

            {/* Legend */}
            <div className="flex flex-col gap-2">
              {materialEntries.map(([mat, weight]) => (
                <div key={mat} className="flex items-center gap-2 text-xs">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ background: materialColors[mat] ?? 'var(--text-2)' }}
                  />
                  <span className="text-txt-1">{mat}</span>
                  <span className="text-txt-2 ml-auto">{(weight / 1000).toFixed(2)} kg</span>
                </div>
              ))}
              {materialEntries.length === 0 && (
                <span className="text-xs text-txt-2">Sem dados</span>
              )}
            </div>
          </div>
        </div>

        {/* Proximas Conclusoes */}
        <div className="bg-surface-2 border border-border rounded-xl p-5 shadow">
          <h3 className="text-sm font-semibold text-txt-0 mb-4">Proximas Conclusoes</h3>

          <div className="flex flex-col gap-3">
            {printingPrinters.slice(0, 4).map(({ printer, live }) => (
              <div key={printer.id} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0">
                  <IconPrinter className="text-emerald-400 w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-txt-0 font-medium truncate">{printer.name}</p>
                  <p className="text-xs text-txt-2 truncate">{live?.file_name ?? 'Arquivo desconhecido'}</p>
                </div>
                <div className="flex items-center gap-1 text-xs text-txt-1 shrink-0">
                  <IconClock className="text-txt-2" />
                  <span>{live?.time_remaining ? formatTime(live.time_remaining) : '--'}</span>
                </div>
              </div>
            ))}
            {printingPrinters.length === 0 && (
              <span className="text-xs text-txt-2">Nenhuma impressao em andamento</span>
            )}
          </div>
        </div>

        {/* Alertas Recentes */}
        <div className="bg-surface-2 border border-border rounded-xl p-5 shadow">
          <h3 className="text-sm font-semibold text-txt-0 mb-4">Alertas Recentes</h3>

          <div className="flex flex-col gap-3">
            {recentNotifications.map(notif => (
              <div key={notif.id} className="flex items-start gap-3">
                <div className="mt-0.5">{notificationIcon(notif.type)}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-txt-0 truncate">{notif.title}</p>
                  <p className="text-xs text-txt-2">{relativeTime(notif.created_at)}</p>
                </div>
              </div>
            ))}
            {recentNotifications.length === 0 && (
              <span className="text-xs text-txt-2">Nenhum alerta recente</span>
            )}
          </div>
        </div>

        {/* Producao (Resumo) */}
        <div className="bg-surface-2 border border-border rounded-xl p-5 shadow">
          <h3 className="text-sm font-semibold text-txt-0 mb-4">Producao (Resumo)</h3>

          <div className="flex flex-col gap-4">
            {/* Impressoes concluidas */}
            <div>
              <span className="text-xs text-txt-2">Impressoes concluidas</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold text-txt-0">124</span>
                <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400">+18 hoje</span>
              </div>
            </div>

            {/* Taxa de sucesso */}
            <div>
              <span className="text-xs text-txt-2">Taxa de sucesso</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold text-txt-0">{stats?.success_rate?.toFixed(1) ?? '96.2'}%</span>
                <span className="text-xs font-medium text-emerald-400">+2.3%</span>
              </div>
            </div>

            {/* Tempo medio */}
            <div>
              <span className="text-xs text-txt-2">Tempo medio por impressao</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold text-txt-0">3h 42m</span>
                <span className="text-xs font-medium text-emerald-400">-18m</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
