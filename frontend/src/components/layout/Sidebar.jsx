import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Mail, Bell, Building2,
  Users, BarChart3, User, X, ChevronLeft, ChevronRight,
  UserCheck, Users2, MailCheck, Activity
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useQuery } from '@tanstack/react-query'
import { notificationService } from '../../services'
import clsx from 'clsx'

const navGroups = [
  {
    label: 'Overview',
    items: [
      { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    ]
  },
  {
    label: 'Correspondence',
    items: [
      { to: '/correspondence', icon: Mail, label: 'Correspondence' },
    ]
  },
  {
    label: 'Activity',
    items: [
      { to: '/notifications', icon: Bell, label: 'Notifications', badge: true },
    ]
  },
  {
    label: 'Manage',
    manageOnly: true,
    items: [
      { to: '/departments', icon: Building2, label: 'Directorates' },
      { to: '/departments/staff', icon: UserCheck, label: 'Staff' },
      { to: '/departments/staff-groups', icon: Users2, label: 'Staff Groups' },
      { to: '/departments/alert-recipients', icon: MailCheck, label: 'Alert Recipients' },
      { to: '/users', icon: Users, label: 'Users', adminOnly: true },
      { to: '/reports', icon: BarChart3, label: 'Reports' },
      { to: '/reports/email-health', icon: Activity, label: 'Email Health', adminOnly: true },
    ]
  },
  {
    label: 'Account',
    items: [
      { to: '/profile', icon: User, label: 'Profile' },
    ]
  }
]

export default function Sidebar({ open, onClose, compact, onToggleCompact }) {
  const { user, isAdmin, canAccessManage } = useAuth()

  const { data: countData } = useQuery({
    queryKey: ['unread-count'],
    queryFn: notificationService.unreadCount,
    refetchInterval: 30_000,
  })
  const unreadCount = countData?.unread_count || 0

  const allItems = navGroups
    .filter(g => !(g.manageOnly && !canAccessManage))
    .flatMap(g => g.items)
    .filter(item => !(item.adminOnly && !isAdmin))

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 z-20 lg:hidden"
          style={{ background: 'var(--bg-overlay)' }}
          onClick={onClose}
        />
      )}

      {/* Sidebar panel */}
      <aside
        className={clsx(
          'flex flex-col z-30 transition-all duration-[280ms] flex-shrink-0',
          'fixed lg:relative inset-y-0 left-0',
          !open && 'pointer-events-none lg:pointer-events-auto',
          open
            ? compact ? 'w-[64px]' : 'w-[228px]'
            : 'w-0 lg:w-[64px]',
        )}
        style={{
          background: 'var(--bg-surface)',
          backdropFilter: 'var(--blur-sm)',
          WebkitBackdropFilter: 'var(--blur-sm)',
          borderRight: '0.5px solid var(--border-subtle)',
          overflowX: 'hidden',
        }}
      >
        {/* Brand */}
        <div
          className="flex items-center h-[56px] px-3.5 flex-shrink-0 border-b gap-2.5"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div
            className="w-8 h-8 rounded-[11px] flex items-center justify-center text-white font-[800] text-[13px] flex-shrink-0"
            style={{ background: 'linear-gradient(140deg, var(--accent-indigo) 0%, var(--accent-blue) 100%)' }}
          >
            A
          </div>
          {!compact && (
            <span
              className="font-[700] text-[15px] tracking-tight whitespace-nowrap"
              style={{ color: 'var(--text-primary)' }}
            >
              Alert Man
            </span>
          )}
          <button
            onClick={onClose}
            className="lg:hidden ml-auto w-7 h-7 flex items-center justify-center rounded-[8px] flex-shrink-0"
            style={{ color: 'var(--text-tertiary)' }}
          >
            <X size={14} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-2 overflow-y-auto overflow-x-hidden">
          {compact ? (
            /* ─── Icon rail ─── */
            <div className="flex flex-col items-center gap-0.5 px-2">
              {allItems.map(item => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={item.label}
                  className={({ isActive }) =>
                    clsx(
                      'relative w-10 h-10 flex items-center justify-center rounded-[10px] no-underline transition-all duration-150',
                      isActive ? 'nav-item--active' : 'nav-item'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <item.icon size={17} strokeWidth={isActive ? 2.2 : 1.7} />
                      {item.badge && unreadCount > 0 && (
                        <span
                          className="absolute top-1 right-1 min-w-[14px] h-3.5 flex items-center justify-center rounded-full text-white text-[8px] font-[700] px-0.5"
                          style={{ background: 'var(--accent-red)', lineHeight: 1 }}
                        >
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          ) : (
            /* ─── Full labels ─── */
            <div className="px-2.5">
              {navGroups.map(group => {
                if (group.manageOnly && !canAccessManage) return null
                const visibleItems = group.items.filter(item => !(item.adminOnly && !isAdmin))
                if (!visibleItems.length) return null
                return (
                  <div key={group.label} className="mb-0.5">
                    <p
                      className="px-2 pt-3 pb-1 text-[11px] font-[700] uppercase tracking-[0.09em]"
                      style={{ color: 'var(--text-tertiary)' }}
                    >
                      {group.label}
                    </p>
                    {visibleItems.map(item => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        className={({ isActive }) =>
                          clsx(
                            'flex items-center gap-2.5 px-2.5 py-[8px] rounded-[10px] text-[14px] no-underline transition-all duration-150 select-none mb-0.5',
                            isActive ? 'nav-item--active font-[600]' : 'nav-item font-[450]'
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <item.icon size={15} strokeWidth={isActive ? 2.2 : 1.8} className="flex-shrink-0" />
                            <span className="flex-1 leading-none whitespace-nowrap">{item.label}</span>
                            {item.badge && unreadCount > 0 && (
                              <span
                                className="min-w-[18px] h-[18px] flex items-center justify-center rounded-full text-white text-[9px] font-[700] px-1 flex-shrink-0"
                                style={{ background: 'var(--accent-red)' }}
                              >
                                {unreadCount > 99 ? '99+' : unreadCount}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    ))}
                  </div>
                )
              })}
            </div>
          )}
        </nav>

        {/* Collapse toggle (desktop) */}
        <button
          onClick={onToggleCompact}
          className="hidden lg:flex items-center justify-center h-8 mx-2.5 mb-2 rounded-[10px] gap-1.5 transition-colors flex-shrink-0"
          style={{
            color: 'var(--text-tertiary)',
            background: 'var(--border-subtle)',
            border: '0.5px solid var(--border-default)',
            minHeight: 32,
          }}
          title={compact ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {compact
            ? <ChevronRight size={13} />
            : <><ChevronLeft size={13} /><span className="text-[11.5px] font-[500]">Collapse</span></>
          }
        </button>

        {/* User chip */}
        {!compact ? (
          <NavLink
            to="/profile"
            className="flex items-center gap-2.5 mx-2.5 mb-3 px-2.5 py-2 rounded-[10px] no-underline transition-colors"
            style={{ background: 'var(--border-subtle)' }}
          >
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[11px] font-[700] flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, var(--accent-teal), var(--accent-blue))' }}
            >
              {user?.full_name?.charAt(0) || '?'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[12.5px] font-[500] truncate leading-none mb-[3px]"
                style={{ color: 'var(--text-primary)' }}>
                {user?.full_name}
              </p>
              <p className="text-[11px] truncate capitalize"
                style={{ color: 'var(--text-tertiary)' }}>
                {user?.role?.replace(/_/g, ' ')}
              </p>
            </div>
          </NavLink>
        ) : (
          <NavLink
            to="/profile"
            className="flex items-center justify-center w-10 h-10 mx-auto mb-3 rounded-full no-underline flex-shrink-0"
            title={user?.full_name}
            style={{ background: 'linear-gradient(135deg, var(--accent-teal), var(--accent-blue))' }}
          >
            <span className="text-white text-[12px] font-[700]">
              {user?.full_name?.charAt(0) || '?'}
            </span>
          </NavLink>
        )}
      </aside>
    </>
  )
}
