import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import TopBar from './TopBar'
import KeyboardShortcuts from '../ui/KeyboardShortcuts'

export default function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [compact, setCompact] = useState(false)

  return (
    <div
      className="flex h-screen overflow-hidden"
      style={{ background: 'var(--bg-base)' }}
    >
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        compact={compact}
        onToggleCompact={() => setCompact(c => !c)}
      />

      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <TopBar onMenuClick={() => setSidebarOpen(o => !o)} />
        <main className="flex-1 overflow-y-auto">
          <div className="p-5 lg:p-8 max-w-[1440px] mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
      <KeyboardShortcuts />
    </div>
  )
}
