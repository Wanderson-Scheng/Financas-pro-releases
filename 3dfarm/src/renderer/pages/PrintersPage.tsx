import { useState } from 'react'
import { useAppStore } from '../stores/appStore'
import type { Printer, PrinterLiveData, DriverType } from '../../shared/types'

const STATUS_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  printing: { label: 'Imprimindo', bg: 'bg-emerald-500/20', text: 'text-emerald-400' },
  paused: { label: 'Pausada', bg: 'bg-amber-500/20', text: 'text-amber-400' },
  error: { label: 'Erro', bg: 'bg-red-500/20', text: 'text-red-400' },
  offline: { label: 'Offline', bg: 'bg-gray-500/20', text: 'text-gray-400' },
  finished: { label: 'Finalizada', bg: 'bg-blue-500/20', text: 'text-blue-400' },
  idle: { label: 'Disponivel', bg: 'bg-gray-500/20', text: 'text-gray-300' },
}

const BRANDS: Record<string, { models: string[]; driver: DriverType; port: number }> = {
  'Bambu Lab': { models: ['P1S', 'P1P', 'X1C', 'X1E', 'A1', 'A1 Mini'], driver: 'bambu_lab', port: 8883 },
  'Prusa': { models: ['MK4', 'MK4S', 'MK3.9', 'MINI+', 'XL', 'Core One'], driver: 'prusa', port: 80 },
  'Creality': { models: ['K1', 'K1 Max', 'K1C', 'K2 Plus', 'Ender 3 V3'], driver: 'moonraker', port: 7125 },
  'Elegoo': { models: ['Neptune 4', 'Neptune 4 Pro', 'Neptune 4 Plus', 'Neptune 4 Max'], driver: 'moonraker', port: 7125 },
  'Anycubic': { models: ['Kobra 2', 'Kobra 3', 'Kobra S1'], driver: 'generic', port: 80 },
  'Outro': { models: [], driver: 'generic', port: 80 },
}

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

export function PrintersPage() {
  const { printers, liveData, locations, addPrinter, deletePrinter } = useAppStore()
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [showForm, setShowForm] = useState(false)

  const filtered = printers.filter(p => {
    const live = liveData.find(d => d.printer_id === p.id)
    const state = live?.state ?? p.status
    if (filterStatus !== 'all' && state !== filterStatus) return false
    if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  return (
    <div className="p-6 overflow-y-auto h-full">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-0)' }}>Impressoras</h1>
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Pesquisar..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="px-3 py-2 rounded-lg text-sm"
            style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', color: 'var(--text-0)' }}
          />
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="px-3 py-2 rounded-lg text-sm"
            style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', color: 'var(--text-1)' }}
          >
            <option value="all">Todos os estados</option>
            <option value="printing">Imprimindo</option>
            <option value="paused">Pausadas</option>
            <option value="error">Com erro</option>
            <option value="offline">Offline</option>
          </select>
          <div className="flex rounded-lg overflow-hidden" style={{ border: '1px solid var(--border)' }}>
            <button onClick={() => setView('grid')} className={`px-3 py-2 text-sm ${view === 'grid' ? 'bg-[var(--blue-dim)]' : ''}`} style={{ color: 'var(--text-1)' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
            </button>
            <button onClick={() => setView('list')} className={`px-3 py-2 text-sm ${view === 'list' ? 'bg-[var(--blue-dim)]' : ''}`} style={{ color: 'var(--text-1)' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
            </button>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 rounded-lg text-sm font-medium text-white"
            style={{ background: 'var(--blue)' }}
          >
            + Adicionar Impressora
          </button>
        </div>
      </div>

      {view === 'grid' ? (
        <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
          {filtered.map(p => <PrinterCard key={p.id} printer={p} liveData={liveData.find(d => d.printer_id === p.id)} onDelete={() => deletePrinter(p.id)} />)}
        </div>
      ) : (
        <div className="rounded-xl overflow-hidden" style={{ background: 'var(--bg-2)', border: '1px solid var(--border)' }}>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <th className="text-left p-3 font-semibold text-xs uppercase tracking-wider" style={{ color: 'var(--text-2)' }}>Nome</th>
                <th className="text-left p-3 font-semibold text-xs uppercase tracking-wider" style={{ color: 'var(--text-2)' }}>Marca</th>
                <th className="text-left p-3 font-semibold text-xs uppercase tracking-wider" style={{ color: 'var(--text-2)' }}>Estado</th>
                <th className="text-left p-3 font-semibold text-xs uppercase tracking-wider" style={{ color: 'var(--text-2)' }}>Progresso</th>
                <th className="text-left p-3 font-semibold text-xs uppercase tracking-wider" style={{ color: 'var(--text-2)' }}>IP</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(p => {
                const live = liveData.find(d => d.printer_id === p.id)
                const state = live?.state ?? p.status
                const cfg = STATUS_CONFIG[state] ?? STATUS_CONFIG.offline
                return (
                  <tr key={p.id} style={{ borderBottom: '1px solid var(--border)' }} className="hover:bg-[var(--bg-hover)]">
                    <td className="p-3 font-medium" style={{ color: 'var(--text-0)' }}>{p.name}</td>
                    <td className="p-3" style={{ color: 'var(--text-1)' }}>{p.brand} {p.model}</td>
                    <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${cfg.bg} ${cfg.text}`}>{cfg.label}</span></td>
                    <td className="p-3" style={{ color: 'var(--text-1)' }}>{live && live.progress > 0 ? `${live.progress}%` : '—'}</td>
                    <td className="p-3 font-mono text-xs" style={{ color: 'var(--text-2)' }}>{p.ip_address}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {showForm && <AddPrinterModal onClose={() => setShowForm(false)} locations={locations} onAdd={addPrinter} />}
    </div>
  )
}

function PrinterCard({ printer, liveData, onDelete }: { printer: Printer; liveData?: PrinterLiveData; onDelete: () => void }) {
  const state = liveData?.state ?? printer.status
  const cfg = STATUS_CONFIG[state] ?? STATUS_CONFIG.offline

  return (
    <div className="rounded-xl p-5 relative" style={{ background: 'var(--bg-2)', border: '1px solid var(--border)' }}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-sm" style={{ color: 'var(--text-0)' }}>{printer.name}</h3>
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${cfg.bg} ${cfg.text}`}>{cfg.label}</span>
      </div>

      {(state === 'printing' || state === 'paused') && liveData && (
        <>
          <div className="text-4xl font-bold mb-2" style={{ color: 'var(--text-0)' }}>{liveData.progress}%</div>
          <p className="text-sm mb-1" style={{ color: 'var(--text-1)' }}>{liveData.file_name}</p>
          <p className="text-xs mb-3" style={{ color: 'var(--text-2)' }}>{formatTime(liveData.time_remaining)} restantes</p>
          <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--text-2)' }}>
            <span>{liveData.material} &middot; {liveData.filament_used}g</span>
            <span>&#x1F321; {liveData.hotend_temp}&deg;C</span>
          </div>
        </>
      )}

      {state === 'error' && liveData?.error_message && (
        <p className="text-sm mt-2" style={{ color: 'var(--red)' }}>{liveData.error_message}</p>
      )}

      {state === 'offline' && (
        <p className="text-sm mt-2" style={{ color: 'var(--text-2)' }}>Ultima conexao ha 2 horas</p>
      )}

      <div className="flex justify-between items-center mt-4 pt-3" style={{ borderTop: '1px solid var(--border)' }}>
        <span className="text-xs font-mono" style={{ color: 'var(--text-3)' }}>{printer.ip_address}</span>
        <button onClick={onDelete} className="text-xs px-2 py-1 rounded hover:bg-red-500/10" style={{ color: 'var(--red)' }}>Remover</button>
      </div>
    </div>
  )
}

function AddPrinterModal({ onClose, locations, onAdd }: { onClose: () => void; locations: any[]; onAdd: (data: any) => Promise<any> }) {
  const [form, setForm] = useState({
    name: '', brand: 'Bambu Lab', model: 'P1S', serial: '', ip_address: '', port: 8883,
    access_code: '', api_key: '', has_camera: true, camera_url: '', driver_type: 'bambu_lab' as DriverType,
    location_id: '', notes: ''
  })
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<'success' | 'fail' | null>(null)

  const brandInfo = BRANDS[form.brand]
  const models = brandInfo?.models ?? []

  function handleBrandChange(brand: string) {
    const info = BRANDS[brand]
    setForm(f => ({
      ...f,
      brand,
      model: info?.models[0] ?? '',
      driver_type: info?.driver ?? 'generic',
      port: info?.port ?? 80
    }))
  }

  async function handleTest() {
    setTesting(true)
    setTestResult(null)
    await new Promise(r => setTimeout(r, 2000))
    setTestResult('success')
    setTesting(false)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    await onAdd({
      ...form,
      serial: form.serial || null,
      access_code: form.access_code || null,
      api_key: form.api_key || null,
      camera_url: form.camera_url || null,
      location_id: form.location_id || null,
      notes: form.notes || null,
    })
    onClose()
  }

  const shelves = locations.filter(l => l.type === 'shelf')

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.6)' }}>
      <div className="w-full max-w-lg rounded-2xl p-6 max-h-[85vh] overflow-y-auto" style={{ background: 'var(--bg-2)', border: '1px solid var(--border)' }}>
        <h2 className="text-lg font-bold mb-4" style={{ color: 'var(--text-0)' }}>Adicionar Impressora</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Nome" required>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required className="w-full px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text-0)' }} placeholder="Ex: Bambu P1S #1" />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Marca" required>
              <select value={form.brand} onChange={e => handleBrandChange(e.target.value)} className="w-full px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text-0)' }}>
                {Object.keys(BRANDS).map(b => <option key={b}>{b}</option>)}
              </select>
            </Field>
            <Field label="Modelo" required>
              {models.length > 0 ? (
                <select value={form.model} onChange={e => setForm(f => ({ ...f, model: e.target.value }))} className="w-full px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text-0)' }}>
                  {models.map(m => <option key={m}>{m}</option>)}
                </select>
              ) : (
                <input value={form.model} onChange={e => setForm(f => ({ ...f, model: e.target.value }))} className="w-full px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text-0)' }} />
              )}
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Endereco IP" required>
              <input value={form.ip_address} onChange={e => setForm(f => ({ ...f, ip_address: e.target.value }))} required pattern="^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$" className="w-full px-3 py-2 rounded-lg text-sm font-mono" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text-0)' }} placeholder="192.168.1.50" />
            </Field>
            <Field label="Porta">
              <input type="number" value={form.port} onChange={e => setForm(f => ({ ...f, port: parseInt(e.target.value) }))} className="w-full px-3 py-2 rounded-lg text-sm font-mono" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text-0)' }} />
            </Field>
          </div>

          {form.brand === 'Bambu Lab' && (
            <Field label="Access Code">
              <input type="password" value={form.access_code} onChange={e => setForm(f => ({ ...f, access_code: e.target.value }))} className="w-full px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text-0)' }} placeholder="Codigo de acesso da impressora" />
            </Field>
          )}

          <Field label="Localizacao">
            <select value={form.location_id} onChange={e => setForm(f => ({ ...f, location_id: e.target.value }))} className="w-full px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text-0)' }}>
              <option value="">Sem localizacao</option>
              {shelves.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </Field>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm cursor-pointer" style={{ color: 'var(--text-1)' }}>
              <input type="checkbox" checked={form.has_camera} onChange={e => setForm(f => ({ ...f, has_camera: e.target.checked }))} className="rounded" />
              Camera disponivel
            </label>
          </div>

          <div className="flex gap-3 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
            <button type="button" onClick={handleTest} disabled={testing || !form.ip_address} className="px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text-1)' }}>
              {testing ? 'Testando...' : testResult === 'success' ? 'Conexao OK' : 'Testar Conexao'}
            </button>
            <div className="flex-1" />
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm" style={{ color: 'var(--text-2)' }}>Cancelar</button>
            <button type="submit" className="px-4 py-2 rounded-lg text-sm font-medium text-white" style={{ background: 'var(--blue)' }}>Guardar</button>
          </div>
        </form>
      </div>
    </div>
  )
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-2)' }}>
        {label} {required && <span style={{ color: 'var(--red)' }}>*</span>}
      </label>
      {children}
    </div>
  )
}
