import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import {
  Mail, AlertTriangle, Calendar, TrendingUp, ArrowRight,
  Building2, CheckCircle2, Clock, Users, Bell, Inbox
} from 'lucide-react'
import { correspondenceService, notificationService } from '../services'
import { useAuth } from '../context/AuthContext'
import Badge from '../components/ui/Badge'
import Spinner from '../components/ui/Spinner'
import { format, formatDistanceToNowStrict, parseISO } from 'date-fns'

export default function Dashboard() {
  const { user, isAdmin } = useAuth()
  const navigate = useNavigate()

  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: correspondenceService.dashboard,
    refetchInterval: 60_000,
  })

  const { data: notifData } = useQuery({
    queryKey: ['notifications-recent'],
    queryFn: () => notificationService.list({ page_size: 5, is_read: false }),
    select: d => (d?.results || d || []).slice(0, 5),
  })
  const recentNotifs = notifData || []

  const greeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 17) return 'Good afternoon'
    return 'Good evening'
  }

  const total = stats?.total || 0
  const completed = stats?.completed || 0
  const completionPct = total > 0 ? Math.round((completed / total) * 100) : 0

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spinner size="lg" />
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1
            className="text-[26px] font-[700] tracking-[-0.03em]"
            style={{ color: 'var(--text-primary)' }}
          >
            {greeting()}, {user?.full_name?.split(' ')[0]}.
          </h1>
          <p className="text-[13.5px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {format(new Date(), 'EEEE, d MMMM yyyy')}
          </p>
        </div>
        <Link
          to="/correspondence/new"
          className="lux-btn lux-btn-primary lux-btn-md hidden sm:inline-flex flex-shrink-0"
        >
          <Mail size={14} />
          New Correspondence
        </Link>
      </div>

      {/* ── Overdue urgency banner ── */}
      {stats?.overdue > 0 && (
        <Link
          to="/correspondence?overdue=true"
          className="flex items-center gap-3 px-4 py-3 rounded-2xl no-underline"
          style={{
            background: 'var(--accent-red-bg)',
            border: '1px solid rgba(255,59,48,0.25)',
          }}
        >
          <AlertTriangle size={16} style={{ color: 'var(--accent-red)', flexShrink: 0 }} />
          <p className="text-[13.5px] font-[500] flex-1" style={{ color: 'var(--accent-red)' }}>
            {stats.overdue} item{stats.overdue !== 1 ? 's are' : ' is'} overdue and need{stats.overdue === 1 ? 's' : ''} attention
          </p>
          <ArrowRight size={14} style={{ color: 'var(--accent-red)', flexShrink: 0 }} />
        </Link>
      )}

      {/* ── 4 stat cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <BigStatCard
          label="Total"
          value={stats?.total}
          accent="var(--accent-blue)"
          accentBg="var(--accent-blue-bg)"
          icon={<Inbox size={16} />}
          to="/correspondence"
        />
        <BigStatCard
          label="Pending"
          value={stats?.pending}
          accent="var(--accent-orange)"
          accentBg="var(--accent-orange-bg)"
          icon={<Clock size={16} />}
          to="/correspondence?status=pending"
        />
        <BigStatCard
          label="Overdue"
          value={stats?.overdue}
          accent="var(--accent-red)"
          accentBg="var(--accent-red-bg)"
          icon={<AlertTriangle size={16} />}
          to="/correspondence?overdue=true"
          urgent={stats?.overdue > 0}
        />
        <BigStatCard
          label="Completed"
          value={stats?.completed}
          accent="var(--accent-green)"
          accentBg="var(--accent-green-bg)"
          icon={<CheckCircle2 size={16} />}
          to="/correspondence?status=completed"
        />
      </div>

      {/* ── Completion bar ── */}
      {total > 0 && (
        <div className="lux-card px-5 py-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12.5px] font-[500]" style={{ color: 'var(--text-secondary)' }}>
              Overall completion
            </span>
            <span className="text-[13px] font-[700]" style={{ color: 'var(--accent-green)' }}>
              {completionPct}%
            </span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--border-subtle)' }}>
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${completionPct}%`, background: 'var(--accent-green)' }}
            />
          </div>
          <div className="flex items-center gap-4 mt-2.5 flex-wrap">
            {[
              { label: 'In Progress', val: stats?.in_progress, color: 'var(--accent-blue)', to: '/correspondence?status=in_progress' },
              { label: 'Due This Week', val: stats?.due_this_week, color: 'var(--accent-indigo)', to: '/correspondence?upcoming=true' },
              { label: 'Upcoming Meetings', val: stats?.upcoming_meetings, color: 'var(--accent-teal)', to: '/correspondence?view=calendar' },
              { label: 'My Assignments', val: stats?.my_assignments, color: 'var(--accent-pink)', to: '/correspondence?mine=true' },
            ].map(m => (
              <Link key={m.label} to={m.to}
                className="flex items-center gap-1.5 text-[12px] no-underline hover:opacity-80 transition-opacity"
                style={{ color: 'var(--text-secondary)' }}>
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: m.color }} />
                <span style={{ color: 'var(--text-tertiary)' }}>{m.label}</span>
                <span className="font-[600]" style={{ color: 'var(--text-primary)' }}>{m.val ?? 0}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ── Main grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Recent Correspondence — 2 cols */}
        <div className="lux-card lg:col-span-2 flex flex-col">
          <div
            className="flex items-center justify-between px-5 py-3.5 border-b flex-shrink-0"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <h2 className="text-[15px] font-[600]" style={{ color: 'var(--text-primary)' }}>
              Recent Correspondence
            </h2>
            <Link
              to="/correspondence"
              className="flex items-center gap-1 text-[12.5px] font-[500] no-underline"
              style={{ color: 'var(--accent-blue)' }}
            >
              View all <ArrowRight size={12} />
            </Link>
          </div>

          {!stats?.recent?.length ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center flex-1">
              <Mail size={28} className="mb-3" style={{ color: 'var(--text-tertiary)' }} />
              <p className="text-[14px] font-[500] mb-1" style={{ color: 'var(--text-primary)' }}>No correspondence yet</p>
              <Link to="/correspondence/new" className="lux-btn lux-btn-tinted lux-btn-sm mt-2">Log First Item</Link>
            </div>
          ) : (
            <div>
              {stats.recent.map(item => <CorrespondenceRow key={item.id} item={item} />)}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">

          {/* Activity snapshot */}
          <div className="lux-card">
            <div className="px-4 py-3 border-b flex items-center gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
              <TrendingUp size={13} style={{ color: 'var(--accent-indigo)' }} />
              <h3 className="text-[13.5px] font-[600]" style={{ color: 'var(--text-primary)' }}>Activity</h3>
            </div>
            <div className="p-1">
              {[
                { label: 'In Progress', val: stats?.in_progress, color: 'var(--accent-blue)', to: '/correspondence?status=in_progress' },
                { label: 'Due This Week', val: stats?.due_this_week, color: 'var(--accent-indigo)', to: '/correspondence?upcoming=true' },
                { label: 'Upcoming Meetings', val: stats?.upcoming_meetings, color: 'var(--accent-teal)', to: '/correspondence?view=calendar' },
                { label: 'My Assignments', val: stats?.my_assignments, color: 'var(--accent-pink)', to: '/correspondence?mine=true' },
              ].map(m => (
                <Link
                  key={m.label}
                  to={m.to}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-[10px] no-underline transition-colors"
                  style={{ color: 'inherit' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--border-subtle)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: m.color }} />
                  <span className="flex-1 text-[13px]" style={{ color: 'var(--text-secondary)' }}>{m.label}</span>
                  <span className="text-[15px] font-[700] tabular-nums" style={{ color: 'var(--text-primary)' }}>
                    {m.val ?? 0}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* Recent notifications */}
          <div className="lux-card">
            <div className="px-4 py-3 border-b flex items-center justify-between" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center gap-2">
                <Bell size={13} style={{ color: 'var(--accent-orange)' }} />
                <h3 className="text-[13.5px] font-[600]" style={{ color: 'var(--text-primary)' }}>Notifications</h3>
              </div>
              <Link to="/notifications" className="text-[12px] font-[500] no-underline" style={{ color: 'var(--accent-blue)' }}>
                All
              </Link>
            </div>
            {recentNotifs.length === 0 ? (
              <p className="text-[12.5px] text-center py-5" style={{ color: 'var(--text-tertiary)' }}>All caught up 🎉</p>
            ) : (
              <div className="p-1">
                {recentNotifs.map(n => (
                  <Link
                    key={n.id}
                    to={n.correspondence ? `/correspondence/${n.correspondence}` : '/notifications'}
                    className="flex items-start gap-2.5 px-3 py-2.5 rounded-[10px] no-underline transition-colors"
                    style={{ color: 'inherit' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--border-subtle)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <span
                      className="w-1.5 h-1.5 mt-[5px] rounded-full flex-shrink-0"
                      style={{ background: 'var(--accent-blue)' }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-[12.5px] font-[500] leading-snug" style={{ color: 'var(--text-primary)' }}>
                        {n.title || n.message}
                      </p>
                      <p className="text-[11.5px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>
                        {n.created_at ? formatDistanceToNowStrict(parseISO(n.created_at), { addSuffix: true }) : ''}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="lux-card">
            <div className="px-4 py-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <h3 className="text-[13.5px] font-[600]" style={{ color: 'var(--text-primary)' }}>Quick Actions</h3>
            </div>
            <div className="p-1">
              {[
                { label: 'View Calendar', to: '/correspondence?view=calendar', icon: <Calendar size={14} />, color: 'var(--accent-indigo)' },
                { label: 'All Correspondence', to: '/correspondence', icon: <Mail size={14} />, color: 'var(--accent-blue)' },
                { label: 'Overdue Items', to: '/correspondence?overdue=true', icon: <AlertTriangle size={14} />, color: 'var(--accent-red)' },
                { label: 'Reports', to: '/reports', icon: <TrendingUp size={14} />, color: 'var(--accent-green)' },
                ...(isAdmin ? [{ label: 'Manage Users', to: '/users', icon: <Users size={14} />, color: 'var(--accent-teal)' }] : []),
              ].map(item => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-[13px] font-[450] transition-colors no-underline"
                  style={{ color: 'var(--text-secondary)' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--border-subtle)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <span style={{ color: item.color, flexShrink: 0 }}>{item.icon}</span>
                  {item.label}
                  <ArrowRight size={11} className="ml-auto flex-shrink-0" style={{ color: 'var(--text-tertiary)' }} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Directorate breakdown (admin) ── */}
      {isAdmin && stats?.directorate_stats?.length > 0 && (
        <div className="lux-card">
          <div
            className="flex items-center gap-2 px-5 py-3.5 border-b"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <Building2 size={14} style={{ color: 'var(--accent-indigo)' }} />
            <h2 className="text-[15px] font-[600]" style={{ color: 'var(--text-primary)' }}>
              Directorate Overview
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="lux-table">
              <thead>
                <tr>
                  <th>Directorate</th>
                  <th>Total</th>
                  <th>Pending</th>
                  <th>Overdue</th>
                  <th>Progress</th>
                </tr>
              </thead>
              <tbody>
                {stats.directorate_stats.map(d => {
                  const pct = d.total > 0 ? Math.round(((d.total - d.pending - d.overdue) / d.total) * 100) : 0
                  return (
                    <tr key={d.directorate} className="cursor-pointer group"
                      onClick={() => navigate(`/correspondence?directorate=${d.directorate_id || ''}`)}>
                      <td className="font-[500] group-hover:underline" style={{ color: 'var(--accent-blue)' }}>{d.directorate}</td>
                      <td>{d.total}</td>
                      <td>
                        <span style={{ color: d.pending > 0 ? 'var(--accent-orange)' : 'var(--text-tertiary)', fontWeight: d.pending > 0 ? 600 : 400 }}>
                          {d.pending}
                        </span>
                      </td>
                      <td>
                        <span style={{ color: d.overdue > 0 ? 'var(--accent-red)' : 'var(--text-tertiary)', fontWeight: d.overdue > 0 ? 700 : 400 }}>
                          {d.overdue}
                        </span>
                      </td>
                      <td style={{ minWidth: 100 }}>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--border-subtle)' }}>
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${pct}%`, background: pct > 60 ? 'var(--accent-green)' : pct > 30 ? 'var(--accent-orange)' : 'var(--accent-red)' }}
                            />
                          </div>
                          <span className="text-[11.5px] font-[600] tabular-nums" style={{ color: 'var(--text-tertiary)', minWidth: 28 }}>
                            {pct}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

function BigStatCard({ label, value, icon, accent, accentBg, to, urgent }) {
  const inner = (
    <div
      className="lux-card p-5 cursor-pointer transition-shadow hover:shadow-lux-md"
      style={urgent ? { border: '1px solid rgba(255,59,48,0.3)' } : {}}
    >
      <div className="flex items-center justify-between mb-3">
        <div
          className="w-8 h-8 rounded-[10px] flex items-center justify-center"
          style={{ background: accentBg, color: accent }}
        >
          {icon}
        </div>
        <ArrowRight size={12} style={{ color: 'var(--text-tertiary)' }} />
      </div>
      <p className="text-[28px] font-[700] tracking-[-0.04em] leading-none" style={{ color: urgent ? accent : 'var(--text-primary)' }}>
        {value ?? '—'}
      </p>
      <p className="text-[12px] font-[500] mt-1.5 uppercase tracking-[0.04em]" style={{ color: 'var(--text-tertiary)' }}>
        {label}
      </p>
    </div>
  )
  return (
    <Link to={to} className="block no-underline" style={{ color: 'inherit' }}>
      {inner}
    </Link>
  )
}

function CorrespondenceRow({ item }) {
  return (
    <Link
      to={`/correspondence/${item.id}`}
      className="flex items-center gap-3 px-5 py-3.5 border-b last:border-b-0 no-underline transition-colors"
      style={{ borderColor: 'var(--border-subtle)', color: 'inherit' }}
      onMouseEnter={e => e.currentTarget.style.background = 'var(--border-subtle)'}
      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
    >
      <div
        className="w-9 h-9 rounded-[10px] flex items-center justify-center flex-shrink-0 text-[16px]"
        style={{ background: 'var(--border-subtle)' }}
      >
        {typeIcon(item.correspondence_type)}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[13.5px] font-[500] truncate" style={{ color: 'var(--text-primary)' }}>
          {item.subject}
        </p>
        <p className="text-[12px] mt-0.5 truncate" style={{ color: 'var(--text-tertiary)' }}>
          {item.correspondence_id}
          {item.sender ? ` · ${item.sender}` : ''}
          {item.directorate_name ? ` · ${item.directorate_name}` : ''}
        </p>
      </div>
      <div className="flex flex-col items-end gap-1 flex-shrink-0">
        <Badge value={item.status} />
        <span className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
          {item.created_at ? formatDistanceToNowStrict(parseISO(item.created_at), { addSuffix: true }) : ''}
        </span>
      </div>
    </Link>
  )
}

function typeIcon(type) {
  const map = {
    letter: '📧', memo: '📝', meeting_notice: '📋',
    request: '📩', invitation: '💌', internal: '🔖', other: '📌'
  }
  return map[type] || '📌'
}
