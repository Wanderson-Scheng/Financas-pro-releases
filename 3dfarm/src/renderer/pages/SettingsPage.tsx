import { useAppStore } from '../stores/appStore'
import type { ThemeMode } from '../../shared/types'

export function SettingsPage() {
  const { user, theme, setTheme, updateUser } = useAppStore()

  const themes: { value: ThemeMode; label: string; desc: string }[] = [
    { value: 'dark', label: 'Escuro', desc: 'Interface escura, ideal para ambientes com pouca luz' },
    { value: 'light', label: 'Claro', desc: 'Interface clara, ideal para ambientes bem iluminados' },
    { value: 'system', label: 'Sistema', desc: 'Segue a preferencia do sistema operativo' },
  ]

  return (
    <div className="p-6 overflow-y-auto h-full max-w-3xl">
      <h1 className="text-2xl font-bold tracking-tight mb-8" style={{ color: 'var(--text-0)' }}>Configuracoes</h1>

      <Section title="Aparencia">
        <div className="grid grid-cols-3 gap-3">
          {themes.map(t => (
            <button
              key={t.value}
              onClick={() => setTheme(t.value)}
              className="p-4 rounded-xl text-left transition-all"
              style={{
                background: theme === t.value ? 'var(--blue-dim)' : 'var(--bg-3)',
                border: `2px solid ${theme === t.value ? 'var(--blue)' : 'var(--border)'}`,
              }}
            >
              <div className="flex items-center gap-2 mb-2">
                <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${theme === t.value ? 'border-[var(--blue)]' : 'border-[var(--text-3)]'}`}>
                  {theme === t.value && <div className="w-2 h-2 rounded-full" style={{ background: 'var(--blue)' }} />}
                </div>
                <span className="font-medium text-sm" style={{ color: 'var(--text-0)' }}>{t.label}</span>
              </div>
              <p className="text-xs" style={{ color: 'var(--text-2)' }}>{t.desc}</p>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Perfil">
        <div className="space-y-4">
          <Field label="Nome">
            <input
              defaultValue={user?.name ?? ''}
              onBlur={e => updateUser({ name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg text-sm"
              style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text-0)' }}
            />
          </Field>
          <Field label="Email">
            <input
              defaultValue={user?.email ?? ''}
              onBlur={e => updateUser({ email: e.target.value })}
              className="w-full px-3 py-2 rounded-lg text-sm"
              style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text-0)' }}
            />
          </Field>
        </div>
      </Section>

      <Section title="Rede">
        <div className="space-y-4">
          <Field label="Range de IP para scan">
            <input
              defaultValue="192.168.1.1-254"
              className="w-full px-3 py-2 rounded-lg text-sm font-mono"
              style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text-0)' }}
            />
          </Field>
          <Field label="Intervalo de atualizacao">
            <select className="w-full px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text-0)' }}>
              <option value="5">5 segundos</option>
              <option value="10" selected>10 segundos</option>
              <option value="30">30 segundos</option>
              <option value="60">60 segundos</option>
            </select>
          </Field>
        </div>
      </Section>

      <Section title="Notificacoes">
        <div className="space-y-3">
          <Toggle label="Impressao concluida" defaultChecked />
          <Toggle label="Impressora com erro" defaultChecked />
          <Toggle label="Impressora offline" defaultChecked />
          <Toggle label="Impressora pausada" />
          <Toggle label="Stock de filamento baixo" defaultChecked />
          <Toggle label="Som de alerta" />
        </div>
      </Section>

      <Section title="Sobre">
        <div className="space-y-2 text-sm" style={{ color: 'var(--text-1)' }}>
          <p><strong style={{ color: 'var(--text-0)' }}>3DFarm</strong> v1.0.0</p>
          <p>Gestor Universal para Farms de Impressao 3D</p>
          <p style={{ color: 'var(--text-2)' }}>2025 Todos os direitos reservados</p>
        </div>
      </Section>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-8">
      <h2 className="text-sm font-semibold uppercase tracking-wider mb-4" style={{ color: 'var(--text-2)' }}>{title}</h2>
      <div className="rounded-xl p-5" style={{ background: 'var(--bg-2)', border: '1px solid var(--border)' }}>
        {children}
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-2)' }}>{label}</label>
      {children}
    </div>
  )
}

function Toggle({ label, defaultChecked }: { label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex items-center justify-between cursor-pointer group">
      <span className="text-sm" style={{ color: 'var(--text-1)' }}>{label}</span>
      <div className="relative">
        <input type="checkbox" defaultChecked={defaultChecked} className="sr-only peer" />
        <div className="w-9 h-5 rounded-full peer-checked:bg-[var(--blue)] transition-colors" style={{ background: 'var(--bg-3)' }} />
        <div className="absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform peer-checked:translate-x-4 shadow" />
      </div>
    </label>
  )
}
