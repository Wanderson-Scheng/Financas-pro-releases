import { useState, type ChangeEvent } from 'react'

interface TitlebarProps {
  userName: string
  unreadCount: number
  onNotificationClick: () => void
  onSearchChange: (query: string) => void
}

export function Titlebar({
  userName,
  unreadCount,
  onNotificationClick,
  onSearchChange,
}: TitlebarProps) {
  const [searchValue, setSearchValue] = useState('')

  const handleSearch = (e: ChangeEvent<HTMLInputElement>) => {
    setSearchValue(e.target.value)
    onSearchChange(e.target.value)
  }

  const handleMinimize = () => window.api.invoke('window:minimize')
  const handleMaximize = () => window.api.invoke('window:maximize')
  const handleClose = () => window.api.invoke('window:close')

  const initials = userName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <header
      className="drag-region fixed top-0 left-0 right-0 z-50 flex items-center h-12 px-4 bg-surface-1 border-b border-border select-none"
    >
      {/* Left: Logo */}
      <div className="flex items-center gap-2 shrink-0 mr-4">
        <div className="w-7 h-7 rounded-lg bg-brand-blue/20 flex items-center justify-center">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-brand-blue"
          >
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
            <line x1="12" y1="22.08" x2="12" y2="12" />
          </svg>
        </div>
        <span className="text-sm font-semibold font-display text-txt-0 tracking-tight">
          3DFarm
        </span>
      </div>

      {/* Center: Search */}
      <div className="no-drag flex-1 max-w-md mx-auto">
        <div className="relative">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="absolute left-3 top-1/2 -translate-y-1/2 text-txt-2 pointer-events-none"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            value={searchValue}
            onChange={handleSearch}
            placeholder="Pesquisar impressoras, trabalhos..."
            className="w-full h-8 pl-9 pr-3 rounded-lg bg-surface-2 border border-border text-sm text-txt-0 placeholder:text-txt-3 outline-none transition-colors focus:border-brand-blue focus:ring-1 focus:ring-brand-blue/30"
          />
        </div>
      </div>

      {/* Right: Actions */}
      <div className="no-drag flex items-center gap-1 shrink-0 ml-4">
        {/* Notification bell */}
        <button
          onClick={onNotificationClick}
          className="relative w-8 h-8 flex items-center justify-center rounded-lg text-txt-1 hover:bg-surface-hover hover:text-txt-0 transition-colors"
          title="Notificações"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 flex items-center justify-center rounded-full bg-brand-red text-[10px] font-bold text-white leading-none">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        {/* Help */}
        <button
          className="w-8 h-8 flex items-center justify-center rounded-lg text-txt-1 hover:bg-surface-hover hover:text-txt-0 transition-colors"
          title="Ajuda"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </button>

        {/* Separator */}
        <div className="w-px h-5 bg-border mx-1" />

        {/* User avatar */}
        <div className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-surface-hover transition-colors cursor-pointer">
          <div className="w-7 h-7 rounded-full bg-brand-blue/20 flex items-center justify-center text-[11px] font-semibold text-brand-blue">
            {initials}
          </div>
          <div className="hidden sm:flex flex-col leading-none">
            <span className="text-xs font-medium text-txt-0 truncate max-w-[120px]">
              {userName}
            </span>
            <span className="text-[10px] text-txt-2">Administrador</span>
          </div>
        </div>

        {/* Separator */}
        <div className="w-px h-5 bg-border mx-1" />

        {/* Window controls */}
        <div className="flex items-center">
          <button
            onClick={handleMinimize}
            className="w-8 h-8 flex items-center justify-center rounded text-txt-2 hover:bg-surface-hover hover:text-txt-0 transition-colors"
            title="Minimizar"
          >
            <svg width="12" height="12" viewBox="0 0 12 12">
              <rect
                x="2"
                y="5.5"
                width="8"
                height="1"
                rx="0.5"
                fill="currentColor"
              />
            </svg>
          </button>
          <button
            onClick={handleMaximize}
            className="w-8 h-8 flex items-center justify-center rounded text-txt-2 hover:bg-surface-hover hover:text-txt-0 transition-colors"
            title="Maximizar"
          >
            <svg width="12" height="12" viewBox="0 0 12 12">
              <rect
                x="2"
                y="2"
                width="8"
                height="8"
                rx="1"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
              />
            </svg>
          </button>
          <button
            onClick={handleClose}
            className="w-8 h-8 flex items-center justify-center rounded text-txt-2 hover:bg-red-500/10 hover:text-brand-red transition-colors"
            title="Fechar"
          >
            <svg width="12" height="12" viewBox="0 0 12 12">
              <path
                d="M3 3l6 6M9 3l-6 6"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </header>
  )
}
