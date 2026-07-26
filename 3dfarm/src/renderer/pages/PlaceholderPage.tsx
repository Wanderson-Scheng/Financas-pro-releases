interface Props {
  title: string
  description: string
  phase: string
}

export function PlaceholderPage({ title, description, phase }: Props) {
  return (
    <div className="p-6 h-full flex items-center justify-center">
      <div className="text-center max-w-md">
        <div className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center" style={{ background: 'var(--blue-dim)', border: '1px solid var(--border)' }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ color: 'var(--blue)' }}>
            <rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>
          </svg>
        </div>
        <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--text-0)' }}>{title}</h2>
        <p className="text-sm mb-4" style={{ color: 'var(--text-1)' }}>{description}</p>
        <span className="inline-block px-3 py-1 rounded-full text-xs font-medium" style={{ background: 'var(--blue-dim)', color: 'var(--blue)' }}>
          {phase}
        </span>
      </div>
    </div>
  )
}
