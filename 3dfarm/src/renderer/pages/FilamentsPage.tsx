import { useState } from 'react'
import { useAppStore } from '../stores/appStore'
import type { Filament } from '../../shared/types'

export function FilamentsPage() {
  const { filaments, addFilament, deleteFilament } = useAppStore()
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')
  const [filterMaterial, setFilterMaterial] = useState('all')

  const totalWeight = filaments.reduce((sum, f) => sum + f.weight_remaining, 0)
  const totalValue = filaments.reduce((sum, f) => sum + (f.price ?? 0), 0)
  const lowStock = filaments.filter(f => f.weight_remaining <= f.low_stock_threshold)

  const filtered = filaments.filter(f => {
    if (filterMaterial !== 'all' && f.material !== filterMaterial) return false
    if (search && !`${f.brand} ${f.material} ${f.color_name}`.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const materials = [...new Set(filaments.map(f => f.material))]

  return (
    <div className="p-6 overflow-y-auto h-full">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-0)' }}>Filamentos</h1>
        <div className="flex items-center gap-3">
          <input type="text" placeholder="Pesquisar..." value={search} onChange={e => setSearch(e.target.value)}
            className="px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', color: 'var(--text-0)' }} />
          <select value={filterMaterial} onChange={e => setFilterMaterial(e.target.value)}
            className="px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', color: 'var(--text-1)' }}>
            <option value="all">Todos os materiais</option>
            {materials.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
          <button onClick={() => setShowForm(true)} className="px-4 py-2 rounded-lg text-sm font-medium text-white" style={{ background: 'var(--blue)' }}>
            + Novo Rolo
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatCard label="Total de Rolos" value={filaments.length.toString()} />
        <StatCard label="Peso em Stock" value={`${(totalWeight / 1000).toFixed(1)} kg`} />
        <StatCard label="Valor em Stock" value={`${totalValue.toFixed(2)} EUR`} />
        <StatCard label="Stock Baixo" value={lowStock.length.toString()} accent={lowStock.length > 0 ? 'var(--amber)' : undefined} />
      </div>

      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
        {filtered.map(f => (
          <div key={f.id} className="rounded-xl p-5" style={{ background: 'var(--bg-2)', border: `1px solid ${f.weight_remaining <= f.low_stock_threshold ? 'var(--amber)' : 'var(--border)'}` }}>
            <div className="flex items-start gap-3 mb-3">
              <div className="w-10 h-10 rounded-full flex-shrink-0 border-2" style={{ backgroundColor: f.color_hex ?? '#666', borderColor: 'var(--border)' }} />
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-sm truncate" style={{ color: 'var(--text-0)' }}>{f.brand} {f.material}</h3>
                <p className="text-xs" style={{ color: 'var(--text-2)' }}>{f.color_name} &middot; {f.diameter}mm</p>
              </div>
              {f.weight_remaining <= f.low_stock_threshold && (
                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-500/20 text-amber-400 flex-shrink-0">Baixo</span>
              )}
            </div>

            <div className="mb-3">
              <div className="flex justify-between text-xs mb-1">
                <span style={{ color: 'var(--text-2)' }}>{f.weight_remaining}g / {f.weight_initial}g</span>
                <span style={{ color: 'var(--text-2)' }}>{Math.round((f.weight_remaining / f.weight_initial) * 100)}%</span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-3)' }}>
                <div className="h-full rounded-full transition-all" style={{
                  width: `${(f.weight_remaining / f.weight_initial) * 100}%`,
                  backgroundColor: f.weight_remaining <= f.low_stock_threshold ? 'var(--amber)' : 'var(--emerald)'
                }} />
              </div>
            </div>

            <div className="flex justify-between items-center text-xs" style={{ color: 'var(--text-2)' }}>
              <span>{f.price ? `${f.price.toFixed(2)} EUR` : '—'}</span>
              <button onClick={() => deleteFilament(f.id)} className="px-2 py-1 rounded hover:bg-red-500/10" style={{ color: 'var(--red)' }}>Remover</button>
            </div>
          </div>
        ))}
      </div>

      {showForm && <AddFilamentModal onClose={() => setShowForm(false)} onAdd={addFilament} />}
    </div>
  )
}

function StatCard({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="rounded-xl p-4" style={{ background: 'var(--bg-2)', border: '1px solid var(--border)' }}>
      <p className="text-xs font-medium mb-1" style={{ color: 'var(--text-2)' }}>{label}</p>
      <p className="text-xl font-bold" style={{ color: accent ?? 'var(--text-0)' }}>{value}</p>
    </div>
  )
}

function AddFilamentModal({ onClose, onAdd }: { onClose: () => void; onAdd: (data: any) => Promise<any> }) {
  const [form, setForm] = useState({
    brand: 'eSUN', material: 'PLA', color_name: 'Branco', color_hex: '#FFFFFF',
    diameter: 1.75, weight_initial: 1000, weight_remaining: 1000, price: 22.99,
    low_stock_threshold: 100, purchase_date: '', lot: '', notes: ''
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    await onAdd({ ...form, location_id: null, spool_id: null })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.6)' }}>
      <div className="w-full max-w-lg rounded-2xl p-6 max-h-[85vh] overflow-y-auto" style={{ background: 'var(--bg-2)', border: '1px solid var(--border)' }}>
        <h2 className="text-lg font-bold mb-4" style={{ color: 'var(--text-0)' }}>Novo Rolo de Filamento</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-2)' }}>Marca</label>
              <input value={form.brand} onChange={e => setForm(f => ({ ...f, brand: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text-0)' }} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-2)' }}>Material</label>
              <select value={form.material} onChange={e => setForm(f => ({ ...f, material: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text-0)' }}>
                {['PLA', 'PLA+', 'PETG', 'ABS', 'ASA', 'TPU', 'Nylon', 'PC', 'PVA', 'HIPS'].map(m => <option key={m}>{m}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-2)' }}>Cor</label>
              <input value={form.color_name} onChange={e => setForm(f => ({ ...f, color_name: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text-0)' }} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-2)' }}>Hex</label>
              <div className="flex gap-2">
                <input type="color" value={form.color_hex} onChange={e => setForm(f => ({ ...f, color_hex: e.target.value }))} className="w-10 h-10 rounded cursor-pointer" />
                <input value={form.color_hex} onChange={e => setForm(f => ({ ...f, color_hex: e.target.value }))}
                  className="flex-1 px-3 py-2 rounded-lg text-sm font-mono" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text-0)' }} />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-2)' }}>Peso (g)</label>
              <input type="number" value={form.weight_initial} onChange={e => setForm(f => ({ ...f, weight_initial: +e.target.value, weight_remaining: +e.target.value }))}
                className="w-full px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text-0)' }} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-2)' }}>Preco (EUR)</label>
              <input type="number" step="0.01" value={form.price} onChange={e => setForm(f => ({ ...f, price: +e.target.value }))}
                className="w-full px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text-0)' }} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-2)' }}>Diametro</label>
              <select value={form.diameter} onChange={e => setForm(f => ({ ...f, diameter: +e.target.value }))}
                className="w-full px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text-0)' }}>
                <option value={1.75}>1.75mm</option>
                <option value={2.85}>2.85mm</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
            <div className="flex-1" />
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm" style={{ color: 'var(--text-2)' }}>Cancelar</button>
            <button type="submit" className="px-4 py-2 rounded-lg text-sm font-medium text-white" style={{ background: 'var(--blue)' }}>Guardar</button>
          </div>
        </form>
      </div>
    </div>
  )
}
