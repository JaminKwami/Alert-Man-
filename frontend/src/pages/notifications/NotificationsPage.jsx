import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { Bell, CheckCheck, Mail, Trash2 } from 'lucide-react'
import { notificationService } from '../../services'
import { useToast } from '../../components/ui/Toast'
import Button from '../../components/ui/Button'
import Spinner from '../../components/ui/Spinner'
import { formatDistanceToNow } from 'date-fns'
import clsx from 'clsx'

const TYPE_ICON = {
  assignment: '👤',
  reassignment: '🔄',
  status_update: '🔄',
  due_date: '⏰',
  meeting: '📅',
  overdue: '⚠️',
  reminder: '🔔',
  general: '📥',
}

export default function NotificationsPage() {
  const navigate = useNavigate()
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const [filter, setFilter] = useState('all') // 'all' | 'unread' | 'read'

  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationService.list({ page_size: 100 }),
    select: d => d?.results || d || [],
  })
  const notifications = data || []

  const markReadMutation = useMutation({
    mutationFn: (id) => notificationService.markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['unread-count'] })
    },
  })

  const markAllMutation = useMutation({
    mutationFn: () => notificationService.markAllRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['unread-count'] })
      addToast({ type: 'success', title: 'All notifications marked as read' })
    },
  })

  const clearReadMutation = useMutation({
    mutationFn: () => notificationService.clearRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      addToast({ type: 'success', title: 'Read notifications cleared' })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => notificationService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['unread-count'] })
    },
  })

  const unread = notifications.filter(n => !n.is_read)
  const readCount = notifications.filter(n => n.is_read).length

  const filtered = filter === 'unread'
    ? notifications.filter(n => !n.is_read)
    : filter === 'read'
    ? notifications.filter(n => n.is_read)
    : notifications

  const handleClick = (n) => {
    if (!n.is_read) markReadMutation.mutate(n.id)
    if (n.correspondence) navigate(`/correspondence/${n.correspondence}`)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-[600] tracking-[-0.02em]" style={{ color: 'var(--text-primary)' }}>
            Notifications
          </h1>
          <p className="text-[13px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {unread.length} unread · {notifications.length} total
          </p>
        </div>
        <div className="flex items-center gap-2">
          {readCount > 0 && (
            <Button
              size="sm"
              variant="ghost"
              loading={clearReadMutation.isPending}
              onClick={() => clearReadMutation.mutate()}
            >
              <Trash2 size={13} />
              Clear read
            </Button>
          )}
          {unread.length > 0 && (
            <Button
              size="sm"
              variant="secondary"
              loading={markAllMutation.isPending}
              onClick={() => markAllMutation.mutate()}
            >
              <CheckCheck size={13} />
              Mark all read
            </Button>
          )}
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-1 p-1 rounded-[14px] w-fit"
        style={{ background: 'var(--bg-surface-alt)', border: '0.5px solid var(--border-subtle)' }}>
        {[
          { key: 'all', label: 'All' },
          { key: 'unread', label: `Unread (${unread.length})` },
          { key: 'read', label: 'Read' },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={clsx(
              'px-4 py-1.5 rounded-[11px] text-[13px] font-[500] transition-all',
              filter === tab.key
                ? 'text-white shadow-sm'
                : 'hover:opacity-80'
            )}
            style={filter === tab.key
              ? { background: 'var(--accent-blue)', color: 'white' }
              : { color: 'var(--text-secondary)' }
            }
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="lux-card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Spinner size="lg" />
          </div>
        ) : !filtered.length ? (
          <div className="flex flex-col items-center py-16 text-center">
            <Bell size={32} className="mb-3" style={{ color: 'var(--text-tertiary)' }} />
            <p className="text-[15px] font-[500]" style={{ color: 'var(--text-primary)' }}>
              {filter === 'unread' ? 'No unread notifications' : filter === 'read' ? 'No read notifications' : 'No notifications yet'}
            </p>
            <p className="text-[13px] mt-1" style={{ color: 'var(--text-tertiary)' }}>
              You'll receive alerts for assignments, reminders, and status changes.
            </p>
          </div>
        ) : (
          <div>
            {filtered.map((n, i) => (
              <button
                key={n.id}
                onClick={() => handleClick(n)}
                className={clsx(
                  'group w-full text-left flex items-start gap-3.5 px-4 py-3.5 transition-colors',
                  'hover:bg-[var(--bg-surface-alt)]',
                  i > 0 ? 'border-t' : '',
                  !n.is_read ? 'bg-[var(--bg-tinted-blue)]' : ''
                )}
                style={{
                  borderColor: 'var(--border-subtle)',
                  background: !n.is_read ? 'var(--bg-tinted-blue)' : undefined,
                }}
              >
                {/* Icon */}
                <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-[16px]"
                  style={{ background: 'var(--border-subtle)' }}>
                  {TYPE_ICON[n.notification_type] || '🔔'}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[13.5px] font-[500] leading-snug"
                      style={{ color: 'var(--text-primary)' }}>
                      {n.title}
                    </p>
                    {!n.is_read && (
                      <span className="w-2 h-2 rounded-full flex-shrink-0 mt-1"
                        style={{ background: 'var(--accent-blue)' }} />
                    )}
                  </div>
                  <p className="text-[12.5px] mt-0.5 text-wrap" style={{ color: 'var(--text-secondary)' }}>
                    {n.message}
                  </p>
                  <p className="text-[11.5px] mt-1.5" style={{ color: 'var(--text-tertiary)' }}>
                    {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                  </p>
                </div>

                {/* Delete */}
                <button
                  onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(n.id) }}
                  className="flex-shrink-0 w-7 h-7 flex items-center justify-center rounded-[8px] opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ color: 'var(--text-tertiary)' }}
                  title="Delete notification"
                >
                  <Trash2 size={12} />
                </button>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
