import { useState } from 'react'
import { useAppStore } from '../stores/appStore'

const LAYOUTS = [4, 9, 16, 25, 36, 49, 64] as const

export function CamerasPage() {
  const { printers, liveData } = useAppStore()
  const [layout, setLayout] = useState<number>(9)
  const [selectedCamera, setSelectedCamera] = useState<string | null>(null)

  const cols = Math.ceil(Math.sqrt(layout))
  const cameraPrinters = printers.filter(p => p.has_camera)

  if (selectedCamera) {
    const printer = printers.find(p => p.id === selectedCamera)
    const live = liveData.find(d => d.printer_id === selectedCamera)
    return (
      <div className="p-6 h-full flex flex-col">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => setSelectedCamera(null)} className="px-3 py-1.5 rounded-lg text-sm" style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', color: 'var(--text-1)' }}>
            &larr; Voltar
          </button>
          <h2 className="text-lg font-bold" style={{ color: 'var(--text-0)' }}>{printer?.name}</h2>
          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-400 animate-pulse">LIVE</span>
        </div>
        <div className="flex-1 rounded-xl overflow-hidden relative" style={{ background: '#000' }}>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ color: 'var(--text-3)' }}>
                <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/>
              </svg>
              <p className="mt-3 text-sm" style={{ color: 'var(--text-2)' }}>Stream de camera</p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-3)' }}>Sera ativado na Fase 12 (Integracoes)</p>
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 p-4" style={{ background: 'linear-gradient(transparent, rgba(0,0,0,0.8))' }}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white font-medium text-sm">{printer?.name}</p>
                <p className="text-gray-300 text-xs">{live?.file_name ?? 'Sem impressao ativa'}</p>
              </div>
              {live && live.progress > 0 && (
                <div className="text-right">
                  <p className="text-white font-bold">{live.progress}%</p>
                  <p className="text-gray-300 text-xs">{Math.floor(live.time_remaining / 3600)}h {Math.floor((live.time_remaining % 3600) / 60)}m restantes</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 overflow-y-auto h-full">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-0)' }}>Cameras ao Vivo</h1>
          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-500/20 text-red-400 animate-pulse">LIVE</span>
        </div>
        <div className="flex items-center gap-1 rounded-lg p-1" style={{ background: 'var(--bg-2)', border: '1px solid var(--border)' }}>
          <span className="text-xs px-2" style={{ color: 'var(--text-2)' }}>Layout:</span>
          {LAYOUTS.map(l => (
            <button
              key={l}
              onClick={() => setLayout(l)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${layout === l ? 'text-white' : ''}`}
              style={{ background: layout === l ? 'var(--blue)' : 'transparent', color: layout === l ? '#fff' : 'var(--text-2)' }}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {Array.from({ length: layout }).map((_, i) => {
          const printer = cameraPrinters[i]
          const live = printer ? liveData.find(d => d.printer_id === printer.id) : null
          const state = live?.state ?? 'offline'

          if (!printer) {
            if (i === cameraPrinters.length) {
              return (
                <div key={i} className="aspect-video rounded-lg flex items-center justify-center cursor-pointer hover:opacity-80 transition-opacity" style={{ background: 'var(--bg-2)', border: '2px dashed var(--border)' }}>
                  <div className="text-center">
                    <span className="text-2xl" style={{ color: 'var(--text-3)' }}>+</span>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-3)' }}>Adicionar camera</p>
                  </div>
                </div>
              )
            }
            return <div key={i} className="aspect-video rounded-lg" style={{ background: 'var(--bg-1)' }} />
          }

          return (
            <div
              key={printer.id}
              className="aspect-video rounded-lg relative cursor-pointer group overflow-hidden"
              style={{ background: '#111' }}
              onClick={() => setSelectedCamera(printer.id)}
            >
              <div className="absolute inset-0 flex items-center justify-center">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ color: 'var(--text-3)' }}>
                  <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/>
                </svg>
              </div>

              <div className="absolute top-2 left-2 right-2 flex items-center justify-between">
                <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-black/60 text-white">{printer.name}</span>
                <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                  state === 'printing' ? 'bg-emerald-500 text-white animate-pulse' :
                  state === 'error' ? 'bg-red-500 text-white' :
                  state === 'offline' ? 'bg-gray-500 text-white' :
                  'bg-blue-500 text-white'
                }`}>
                  {state === 'printing' ? 'LIVE' : state === 'error' ? 'ERRO' : state === 'offline' ? 'OFF' : 'LIVE'}
                </span>
              </div>

              {live && live.progress > 0 && (
                <div className="absolute bottom-0 left-0 right-0 h-1" style={{ background: 'var(--bg-3)' }}>
                  <div className="h-full bg-emerald-500 transition-all" style={{ width: `${live.progress}%` }} />
                </div>
              )}

              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="white"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
