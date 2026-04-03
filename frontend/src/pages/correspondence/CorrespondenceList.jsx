import { useState, useEffect, useRef } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Mail, SlidersHorizontal, ChevronDown, Check } from 'lucide-react'
import { correspondenceService } from '../../services'
import { useAuth } from '../../context/AuthContext'
import Badge from '../../components/ui/Badge'
import Spinner from '../../components/ui/Spinner'
import { format, differenceInDays, parseISO } from 'date-fns'
import clsx from 'clsx'

const STATUSES = [
  { value: '', label: 'All Status' },
  { value: 'pending', label: 'Pending' },
  { value: 'seen', label: 'Seen' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'forwarded', label: 'Forwarded' },
  { value: 'awaiting_response', label: 'Awaiting Response' },
  { value: 'responded', label: 'Responded' },
  { value: 'completed', label: 'Completed' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'closed', label: 'Closed' },
]

const STATUS_LABELS = Object.fromEntries(
  STATUSES.filter(s => s.value).map(s => [s.value, s.label])
)

const PRIORITIES = [
  { value: '', label: 'All Priority' },
  { value: 'urgent', label: 'Urgent' },
  { value: 'high', label: 'High' },
  { value: 'normal', label: 'Normal' },
  { value: 'low', label: 'Low' },
]

const TYPES = [
  { value: '', label: 'All Types' },
  { value: 'letter', label: 'Letter' },
  { value: 'memo', label: 'Memo' },
  { value: 'meeting_notice', label: 'Meeting Notice' },
  { value: 'request', label: 'Request' },
  { value: 'invitation', label: 'Invitation' },
  { value: 'internal', label: 'Internal' },
  { value: 'other', label: 'Other' },
]

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'mine', label: 'My Work' },
  { key: 'pending', label: 'Pending' },
  { key: 'overdue', label: 'Overdue' },
]

function rowUrgencyStyle(item) {
  if (item.status === 'completed' || item.status === 'closed') return {}
  if (item.is_overdue) return { background: 'rgba(255,59,48,0.04)' }
  if (item.due_date) {
    const days = differenceInDays(parseISO(item.due_date), new Date())
    if (days <= 1) return { background: 'rgba(255,59,48,0.03)' }
    if (days <= 3) return { background: 'rgba(255,159,10,0.04)' }
  }
  return {}
}

// Inline status switcher
function InlineStatus({ item }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: (newStatus) => correspondenceService.updateStatus(item.id, { status: newStatus, remarks: '' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['correspondence'] })
      setOpen(false)
    },
  })

  useEffect(() => {
    if (!open) return
    const handle = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [open])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(o => !o) }}
        className="flex items-center gap-1 group"
        title="Change status"
      >
        <Badge value={item.status} />
        <ChevronDown size={10} className="opacity-0 group-hover:opacity-60 transition-opacity flex-shrink-0"
          style={{ color: 'var(--text-tertiary)' }} />
      </button>
      {open && (
        <div className="lux-select-panel" style={{ width: 180, zIndex: 40 }}>
          {STATUSES.filter(s => s.value).map((s, i) => (
            <div key={s.value}>
              {i > 0 && <div className="lux-select-divider" />}
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); mutation.mutate(s.value) }}
                disabled={mutation.isPending}
                className={clsx(
                  'lux-select-option text-[12.5px]',
                  item.status === s.value && 'lux-select-option--selected'
                )}
              >
                <span className="flex-1 text-left">{s.label}</span>
                {item.status === s.value && (
                  <Check size={12} style={{ color: 'var(--accent-blue)', flexShrink: 0 }} />
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function CorrespondenceList() {
  const [searchParams] = useSearchParams()
  const { canRegisterCorrespondence } = useAuth()

  const initTab = searchParams.get('mine') === 'true' ? 'mine'
    : searchParams.get('overdue') === 'true' ? 'overdue'
    : searchParams.get('status') === 'pending' ? 'pending'
    : 'all'

  const [activeTab, setActiveTab] = useState(initTab)
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
    priority: searchParams.get('priority') || '',
    correspondence_type: searchParams.get('type') || '',
    upcoming: searchParams.get('upcoming') === 'true',
    page: 1,
  })

  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => {
    const s = searchParams.get('search')
    if (s) setFilters(f => ({ ...f, search: s }))
  }, [searchParams])

  // Tab-driven params override filter status/overdue
  const tabParams = {
    mine: { assigned_to: 'me' },
    pending: { status: 'pending' },
    overdue: { overdue: true },
    all: {},
  }[activeTab] || {}

  const queryParams = {
    ...(filters.search && { search: filters.search }),
    ...(filters.status && activeTab === 'all' && { status: filters.status }),
    ...(filters.priority && { priority: filters.priority }),
    ...(filters.correspondence_type && { correspondence_type: filters.correspondence_type }),
    ...(filters.upcoming && { upcoming: true }),
    ...tabParams,
    page: filters.page,
  }

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['correspondence', queryParams],
    queryFn: () => correspondenceService.list(queryParams),
    keepPreviousData: true,
  })

  const items = data?.results || data || []
  const count = data?.count || items.length
  const totalPages = data?.count ? Math.ceil(data.count / 20) : 1

  const setFilter = (key, value) => setFilters(f => ({ ...f, [key]: value, page: 1 }))

  const activeFilterCount = [filters.status, filters.priority, filters.correspondence_type, filters.upcoming]
    .filter(Boolean).length

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[22px] font-[600] tracking-[-0.02em]" style={{ color: 'var(--text-primary)' }}>
            Correspondence
          </h1>
          <p className="text-[13px] mt-1" style={{ color: 'var(--text-secondary)' }}>
            {count} {count === 1 ? 'record' : 'records'}
            {isFetching && !isLoading && ' · Refreshing…'}
          </p>
        </div>
        {canRegisterCorrespondence && (
          <Link to="/correspondence/new" className="lux-btn lux-btn-primary lux-btn-md">
            <Plus size={14} />
            New
          </Link>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-[14px] w-fit"
        style={{ background: 'var(--bg-surface-alt)', border: '0.5px solid var(--border-subtle)' }}>
        {TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => { setActiveTab(tab.key); setFilters(f => ({ ...f, page: 1 })) }}
            className={clsx(
              'px-4 py-1.5 rounded-[11px] text-[13px] font-[500] transition-all',
              activeTab === tab.key
                ? 'text-white shadow-sm'
                : 'hover:opacity-80'
            )}
            style={activeTab === tab.key
              ? { background: 'var(--accent-blue)', color: 'white' }
              : { color: 'var(--text-secondary)' }
            }
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search + Filter bar */}
      <div className="lux-card p-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--text-tertiary)' }} />
            <input
              type="text"
              placeholder="Search by subject, sender, reference, ID…"
              value={filters.search}
              onChange={e => setFilter('search', e.target.value)}
              className="lux-input pl-9 h-9 text-[13.5px]"
            />
          </div>
          <button
            onClick={() => setShowFilters(s => !s)}
            className={clsx(
              'lux-btn lux-btn-md h-9 px-3 gap-2',
              activeFilterCount > 0 ? 'lux-btn-tinted' : 'lux-btn-secondary'
            )}
          >
            <SlidersHorizontal size={13} />
            Filters
            {activeFilterCount > 0 && (
              <span className="w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center text-white"
                style={{ background: 'var(--accent-blue)' }}>
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Expanded filters */}
        {showFilters && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 pt-3 border-t"
            style={{ borderColor: 'var(--border-subtle)' }}>
            <select
              value={filters.status}
              onChange={e => setFilter('status', e.target.value)}
              className="lux-input h-9 text-[13px] cursor-pointer"
            >
              {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <select
              value={filters.priority}
              onChange={e => setFilter('priority', e.target.value)}
              className="lux-input h-9 text-[13px] cursor-pointer"
            >
              {PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
            <select
              value={filters.correspondence_type}
              onChange={e => setFilter('correspondence_type', e.target.value)}
              className="lux-input h-9 text-[13px] cursor-pointer"
            >
              {TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <label className="flex items-center gap-2 px-3 h-9 rounded-[14px] cursor-pointer text-[13px]"
              style={{ background: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>
              <input
                type="checkbox"
                checked={filters.upcoming}
                onChange={e => setFilter('upcoming', e.target.checked)}
                className="rounded accent-[var(--accent-indigo)]"
              />
              Due this week
            </label>

            {activeFilterCount > 0 && (
              <button
                onClick={() => setFilters({ search: '', status: '', priority: '', correspondence_type: '', upcoming: false, page: 1 })}
                className="lux-btn lux-btn-ghost lux-btn-sm h-9 text-[12.5px]"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Table */}
      <div className="lux-card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Spinner size="lg" />
          </div>
        ) : !items.length ? (
          <div className="flex flex-col items-center py-16 text-center">
            <Mail size={32} className="mb-3" style={{ color: 'var(--text-tertiary)' }} />
            <p className="text-[15px] font-[500]" style={{ color: 'var(--text-primary)' }}>
              No correspondence found
            </p>
            <p className="text-[13px] mt-1" style={{ color: 'var(--text-tertiary)' }}>
              Try adjusting your filters or search query
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="lux-table">
              <thead>
                <tr>
                  <th>ID / Subject</th>
                  <th>Type</th>
                  <th>Sender</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Assignee</th>
                  <th>Due Date</th>
                  <th>Date Received</th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item.id} className="cursor-pointer" style={rowUrgencyStyle(item)}>
                    <td>
                      <Link
                        to={`/correspondence/${item.id}`}
                        className="no-underline block"
                      >
                        <p className="text-[13px] font-[500] hover:underline"
                          style={{ color: 'var(--accent-blue)' }}>
                          {item.correspondence_id}
                        </p>
                        <p className="text-[12.5px] mt-0.5 max-w-[220px] truncate"
                          style={{ color: 'var(--text-primary)' }}>
                          {item.subject}
                        </p>
                      </Link>
                    </td>
                    <td><Badge value={item.correspondence_type} /></td>
                    <td>
                      <p className="text-[13px] max-w-[140px] truncate" style={{ color: 'var(--text-primary)' }}>
                        {item.sender}
                      </p>
                    </td>
                    <td><Badge value={item.priority} dot /></td>
                    <td><InlineStatus item={item} /></td>
                    <td>
                      <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
                        {item.current_assignee_name || <span style={{ color: 'var(--text-tertiary)' }}>Unassigned</span>}
                      </p>
                    </td>
                    <td>
                      {item.due_date ? (
                        <span
                          className="text-[13px] font-[500]"
                          style={{ color: item.is_overdue ? 'var(--accent-red)' : 'var(--text-primary)' }}
                        >
                          {format(new Date(item.due_date), 'dd MMM yyyy')}
                          {item.is_overdue && ' ⚠️'}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-tertiary)' }}>—</span>
                      )}
                    </td>
                    <td>
                      <span className="text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
                        {format(new Date(item.date_received), 'dd MMM yyyy')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div
            className="flex items-center justify-between px-4 py-3 border-t"
            style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-surface-alt)' }}
          >
            <p className="text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
              Page {filters.page} of {totalPages}
            </p>
            <div className="flex gap-2">
              <button
                disabled={filters.page <= 1}
                onClick={() => setFilters(f => ({ ...f, page: f.page - 1 }))}
                className="lux-btn lux-btn-secondary lux-btn-sm"
              >
                Previous
              </button>
              <button
                disabled={filters.page >= totalPages}
                onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))}
                className="lux-btn lux-btn-secondary lux-btn-sm"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
