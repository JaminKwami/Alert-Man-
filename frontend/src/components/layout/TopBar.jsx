import { useState, useRef, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Menu, Bell, Sun, Moon, LogOut, User, Search, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { useQuery } from '@tanstack/react-query'
import { notificationService } from '../../services'
import { formatDistanceToNow } from 'date-fns'

export default function TopBar({ onMenuClick }) {
  const { user, logout } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const [showNotifs, setShowNotifs] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const notifRef = useRef(null)

  const { data: countData, refetch: refetchCount } = useQuery({
    queryKey: ['unread-count'],
    queryFn: notificationService.unreadCount,
    refetchInterval: 30000,
  })

  const { data: notifications, refetch: refetchNotifs } = useQuery({
    queryKey: ['notifications-preview'],
    queryFn: () => notificationService.list({ unread: true }),
    enabled: showNotifs,
  })

  const unreadCount = countData?.unread_count || 0

  // Ctrl+K / Cmd+K focuses search
  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        document.querySelector('[data-search-input]')?.focus()
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifs(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleMarkAllRead = async () => {
    await notificationService.markAllRead()
    refetchCount()
    refetchNotifs()
  }

  const handleNotifClick = async (notif) => {
    await notificationService.markRead(notif.id)
    refetchCount()
    setShowNotifs(false)
    if (notif.correspondence) {
      navigate(`/correspondence/${notif.correspondence}`)
    }
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/correspondence?search=${encodeURIComponent(searchQuery.trim())}`)
      setSearchQuery('')
    }
  }

  return (
    <header
      className="flex items-center gap-3 px-4 h-[56px] flex-shrink-0 sticky top-0 z-10"
      style={{
        background: 'var(--bg-surface)',
        backdropFilter: 'var(--blur-md)',
        WebkitBackdropFilter: 'var(--blur-md)',
        borderBottom: '0.5px solid var(--border-subtle)',
      }}
    >
      {/* Hamburger */}
      <button
        onClick={onMenuClick}
        className="w-8 h-8 flex items-center justify-center rounded-[10px] transition-colors flex-shrink-0"
        style={{ color: 'var(--text-secondary)' }}
        aria-label="Toggle menu"
      >
        <Menu size={16} />
      </button>

      {/* Always-visible search */}
      <form onSubmit={handleSearchSubmit} className="flex-1 max-w-[420px]">
        <div className="relative flex items-center">
          <Search
            size={13}
            className="absolute left-3 pointer-events-none"
            style={{ color: 'var(--text-tertiary)' }}
          />
          <input
            data-search-input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search correspondence… (Ctrl+K)"
            className="w-full h-8 pl-8 pr-3 text-[13px] rounded-[10px] outline-none border transition-all"
            style={{
              background: 'var(--border-subtle)',
              borderColor: 'transparent',
              color: 'var(--text-primary)',
            }}
            onFocus={e => {
              e.target.style.borderColor = 'var(--accent-blue)'
              e.target.style.background = 'var(--bg-card)'
              e.target.style.boxShadow = '0 0 0 3px var(--accent-blue-bg)'
            }}
            onBlur={e => {
              e.target.style.borderColor = 'transparent'
              e.target.style.background = 'var(--border-subtle)'
              e.target.style.boxShadow = 'none'
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5"
              style={{ color: 'var(--text-tertiary)' }}
            >
              <X size={12} />
            </button>
          )}
        </div>
      </form>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Right actions */}
      <div className="flex items-center gap-1.5">
        {/* Theme */}
        <button
          onClick={toggle}
          className="w-8 h-8 flex items-center justify-center rounded-[10px] transition-colors"
          style={{ color: 'var(--text-secondary)', background: 'var(--border-subtle)' }}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
        </button>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setShowNotifs(o => !o)}
            className="w-8 h-8 flex items-center justify-center rounded-[10px] relative transition-colors"
            style={{ color: 'var(--text-secondary)', background: 'var(--border-subtle)' }}
            aria-label="Notifications"
          >
            <Bell size={14} />
            {unreadCount > 0 && (
              <span
                className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 flex items-center justify-center rounded-full text-white text-[9px] font-[700] px-1"
                style={{ background: 'var(--accent-red)' }}
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <div
              className="absolute right-0 top-10 w-[340px] rounded-[20px] overflow-hidden animate-slide-up z-50"
              style={{
                background: 'var(--bg-sheet)',
                backdropFilter: 'var(--blur-md)',
                WebkitBackdropFilter: 'var(--blur-md)',
                boxShadow: 'var(--shadow-lg)',
                border: '0.5px solid var(--border-subtle)',
              }}
            >
              <div className="flex items-center justify-between px-4 py-3"
                style={{ borderBottom: '0.5px solid var(--border-subtle)' }}>
                <span className="font-[600] text-[14px]" style={{ color: 'var(--text-primary)' }}>
                  Notifications
                </span>
                <div className="flex items-center gap-3">
                  {unreadCount > 0 && (
                    <button onClick={handleMarkAllRead} className="text-[12px] font-[500]" style={{ color: 'var(--accent-blue)' }}>
                      Mark all read
                    </button>
                  )}
                  <Link to="/notifications" onClick={() => setShowNotifs(false)} className="text-[12px]" style={{ color: 'var(--text-tertiary)' }}>
                    See all
                  </Link>
                </div>
              </div>

              <div className="max-h-[300px] overflow-y-auto">
                {!notifications?.results?.length && !notifications?.length ? (
                  <div className="py-8 text-center">
                    <Bell size={22} className="mx-auto mb-2" style={{ color: 'var(--text-tertiary)' }} />
                    <p className="text-[13px]" style={{ color: 'var(--text-tertiary)' }}>No unread notifications</p>
                  </div>
                ) : (
                  (notifications?.results || notifications || []).slice(0, 8).map(notif => (
                    <button
                      key={notif.id}
                      onClick={() => handleNotifClick(notif)}
                      className="w-full flex items-start gap-3 px-4 py-3 text-left transition-colors"
                      style={{
                        borderBottom: '0.5px solid var(--border-subtle)',
                        background: notif.is_read ? 'transparent' : 'var(--accent-blue-bg)',
                      }}
                    >
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-[13px] flex-shrink-0 mt-0.5"
                        style={notifIconStyle(notif.notification_type)}
                      >
                        {notifIcon(notif.notification_type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-[500] truncate" style={{ color: 'var(--text-primary)' }}>
                          {notif.title}
                        </p>
                        <p className="text-[12px] mt-0.5 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                          {notif.message}
                        </p>
                        <p className="text-[11px] mt-1" style={{ color: 'var(--text-tertiary)' }}>
                          {formatDistanceToNow(new Date(notif.created_at), { addSuffix: true })}
                        </p>
                      </div>
                      {!notif.is_read && (
                        <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ background: 'var(--accent-blue)' }} />
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User avatar */}
        <Link
          to="/profile"
          className="w-8 h-8 rounded-full flex items-center justify-center text-white text-[11px] font-[700] transition-opacity hover:opacity-80 flex-shrink-0"
          style={{ background: 'linear-gradient(135deg, var(--accent-teal), var(--accent-blue))' }}
          title={user?.full_name}
        >
          {user?.full_name?.charAt(0) || '?'}
        </Link>

        {/* Logout */}
        <button
          onClick={logout}
          className="w-8 h-8 flex items-center justify-center rounded-[10px] transition-colors"
          style={{ color: 'var(--text-secondary)', background: 'var(--border-subtle)' }}
          aria-label="Log out"
        >
          <LogOut size={14} />
        </button>
      </div>
    </header>
  )
}

function notifIconStyle(type) {
  const map = {
    assignment: { background: 'var(--accent-blue-bg)', color: 'var(--accent-blue)' },
    reassignment: { background: 'var(--accent-indigo-bg)', color: 'var(--accent-indigo)' },
    status_update: { background: 'var(--accent-teal-bg)', color: 'var(--accent-teal)' },
    due_date: { background: 'var(--accent-orange-bg)', color: 'var(--accent-orange)' },
    meeting: { background: 'var(--accent-green-bg)', color: 'var(--accent-green)' },
    overdue: { background: 'var(--accent-red-bg)', color: 'var(--accent-red)' },
    reminder: { background: 'var(--accent-orange-bg)', color: 'var(--accent-orange)' },
  }
  return map[type] || { background: 'var(--border-subtle)', color: 'var(--text-secondary)' }
}

function notifIcon(type) {
  const icons = {
    assignment: '📥', reassignment: '↗️', status_update: '🔄',
    due_date: '📅', meeting: '📋', overdue: '⚠️', reminder: '🔔',
  }
  return icons[type] || '📌'
}
