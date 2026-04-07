import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { BarChart3, TrendingDown, Clock, CheckCircle, AlertTriangle, Calendar } from 'lucide-react'
import { reportService } from '../../services'
import { useAuth } from '../../context/AuthContext'
import { StatCard } from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import Spinner from '../../components/ui/Spinner'
import { format } from 'date-fns'
import clsx from 'clsx'

const TABS = [
  { key: 'summary', label: 'Summary', icon: BarChart3 },
  { key: 'pending', label: 'Pending', icon: Clock },
  { key: 'completed', label: 'Completed', icon: CheckCircle },
  { key: 'overdue', label: 'Overdue', icon: AlertTriangle },
  { key: 'upcoming', label: 'Upcoming', icon: Calendar },
  { key: 'department', label: 'By Department', icon: BarChart3 },
]

function CorrespondenceTable({ items }) {
  const navigate = useNavigate()
  if (!items?.length) {
    return (
      <p className="py-8 text-center text-[13px]" style={{ color: 'var(--text-tertiary)' }}>
        No records found.
      </p>
    )
  }
  return (
    <div className="overflow-x-auto">
      <table className="lux-table">
        <thead>
          <tr>
            <th>ID / Subject</th>
            <th>Sender</th>
            <th>Type</th>
            <th>Priority</th>
            <th>Status</th>
            <th>Due Date</th>
          </tr>
        </thead>
        <tbody>
          {items.map(item => (
            <tr key={item.id} className="cursor-pointer group"
              onClick={() => navigate(`/correspondence/${item.id}`)}>
              <td>
                <p className="text-[12.5px] font-[600] font-mono group-hover:underline" style={{ color: 'var(--accent-blue)' }}>
                  {item.correspondence_id}
                </p>
                <p className="text-[12.5px] max-w-[200px] truncate" style={{ color: 'var(--text-primary)' }}>
                  {item.subject}
                </p>
              </td>
              <td>
                <span className="text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
                  {item.sender}
                </span>
              </td>
              <td><Badge value={item.correspondence_type} /></td>
              <td><Badge value={item.priority} dot /></td>
              <td><Badge value={item.status} /></td>
              <td>
                <span className="text-[12.5px]"
                  style={{ color: item.is_overdue ? 'var(--accent-red)' : 'var(--text-secondary)' }}>
                  {item.due_date ? format(new Date(item.due_date), 'dd MMM yyyy') : '—'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function DeptTable({ items }) {
  const navigate = useNavigate()
  if (!items?.length) {
    return (
      <p className="py-8 text-center text-[13px]" style={{ color: 'var(--text-tertiary)' }}>
        No department data.
      </p>
    )
  }
  return (
    <div className="overflow-x-auto">
      <table className="lux-table">
        <thead>
          <tr>
            <th>Department</th>
            <th>Total</th>
            <th>Pending</th>
            <th>In Progress</th>
            <th>Completed</th>
            <th>Overdue</th>
          </tr>
        </thead>
        <tbody>
          {items.map(d => (
            <tr key={d.directorate_id} className="cursor-pointer group"
              onClick={() => navigate(`/correspondence?directorate=${d.directorate_id}`)}>
              <td>
                <p className="text-[13px] font-[500] group-hover:underline" style={{ color: 'var(--accent-blue)' }}>{d.directorate}</p>
              </td>
              <td><span className="text-[14px] font-[700]" style={{ color: 'var(--text-primary)' }}>{d.total}</span></td>
              <td><span className="text-[13px]" style={{ color: 'var(--accent-orange)' }}>{d.pending}</span></td>
              <td><span className="text-[13px]" style={{ color: 'var(--accent-blue)' }}>{d.in_progress}</span></td>
              <td><span className="text-[13px]" style={{ color: 'var(--accent-green)' }}>{d.completed}</span></td>
              <td><span className="text-[13px]" style={{ color: 'var(--accent-red)' }}>{d.overdue}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState('summary')
  const navigate = useNavigate()

  const summaryQuery = useQuery({
    queryKey: ['report-summary'],
    queryFn: () => reportService.summary(),
    enabled: activeTab === 'summary',
  })
  const pendingQuery = useQuery({
    queryKey: ['report-pending'],
    queryFn: () => reportService.pending(),
    select: d => d?.results || d || [],
    enabled: activeTab === 'pending',
  })
  const completedQuery = useQuery({
    queryKey: ['report-completed'],
    queryFn: () => reportService.completed(),
    select: d => d?.results || d || [],
    enabled: activeTab === 'completed',
  })
  const overdueQuery = useQuery({
    queryKey: ['report-overdue'],
    queryFn: () => reportService.overdue(),
    select: d => d?.results || d || [],
    enabled: activeTab === 'overdue',
  })
  const upcomingQuery = useQuery({
    queryKey: ['report-upcoming'],
    queryFn: () => reportService.upcoming(),
    select: d => d?.results || d || [],
    enabled: activeTab === 'upcoming',
  })
  const deptQuery = useQuery({
    queryKey: ['report-directorate'],
    queryFn: () => reportService.byDirectorate(),
    select: d => d?.results || d || [],
    enabled: activeTab === 'department',
  })

  const summary = summaryQuery.data

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-[22px] font-[600] tracking-[-0.02em]" style={{ color: 'var(--text-primary)' }}>
          Reports
        </h1>
        <p className="text-[13px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
          Correspondence analytics and summaries
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-[16px] overflow-x-auto"
        style={{ background: 'var(--bg-surface-alt)' }}>
        {TABS.map(tab => {
          const Icon = tab.icon
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={clsx(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] text-[13px] font-[500] whitespace-nowrap transition-all',
                activeTab === tab.key
                  ? 'shadow-lux-sm text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
              style={{
                background: activeTab === tab.key ? 'var(--bg-surface)' : 'transparent',
              }}
            >
              <Icon size={13} />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Content */}
      <div className="lux-card p-5">
        {activeTab === 'summary' && (
          summaryQuery.isLoading ? <div className="flex justify-center py-16"><Spinner size="lg" /></div> :
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="cursor-pointer" onClick={() => navigate('/correspondence')}>
                <StatCard title="Total" value={summary?.total || 0} color="blue" />
              </div>
              <div className="cursor-pointer" onClick={() => navigate('/correspondence?status=pending')}>
                <StatCard title="Pending" value={summary?.pending || 0} color="orange" />
              </div>
              <div className="cursor-pointer" onClick={() => navigate('/correspondence?status=in_progress')}>
                <StatCard title="In Progress" value={summary?.in_progress || 0} color="blue" />
              </div>
              <div className="cursor-pointer" onClick={() => navigate('/correspondence?status=completed')}>
                <StatCard title="Completed" value={summary?.completed || 0} color="green" />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="cursor-pointer" onClick={() => navigate('/correspondence?overdue=true')}>
                <StatCard title="Overdue" value={summary?.overdue || 0} color="red" />
              </div>
              <div className="cursor-pointer" onClick={() => navigate('/correspondence?status=closed')}>
                <StatCard title="Closed" value={summary?.closed || 0} color="gray" />
              </div>
              <div className="cursor-pointer" onClick={() => navigate('/correspondence?upcoming=true')}>
                <StatCard title="Due This Week" value={summary?.due_this_week || 0} color="indigo" />
              </div>
              <StatCard title="Archived" value={summary?.archived || 0} color="gray" />
            </div>
            {summary?.by_priority && (
              <div>
                <h3 className="text-[12px] font-[600] uppercase tracking-widest mb-3"
                  style={{ color: 'var(--text-tertiary)' }}>
                  By Priority
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {Object.entries(summary.by_priority).map(([k, v]) => (
                    <div key={k} className="px-4 py-3 rounded-[14px] cursor-pointer transition-shadow hover:shadow-lux-md"
                      style={{ background: 'var(--bg-surface-alt)' }}
                      onClick={() => navigate(`/correspondence?priority=${k}`)}>
                      <p className="text-[12px] font-[600] uppercase tracking-wider mb-1"
                        style={{ color: 'var(--text-secondary)' }}>
                        {k}
                      </p>
                      <p className="text-[22px] font-[700]" style={{ color: 'var(--text-primary)' }}>{v}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'pending' && (
          pendingQuery.isLoading ? <div className="flex justify-center py-16"><Spinner size="lg" /></div> :
          <CorrespondenceTable items={pendingQuery.data} />
        )}

        {activeTab === 'completed' && (
          completedQuery.isLoading ? <div className="flex justify-center py-16"><Spinner size="lg" /></div> :
          <CorrespondenceTable items={completedQuery.data} />
        )}

        {activeTab === 'overdue' && (
          overdueQuery.isLoading ? <div className="flex justify-center py-16"><Spinner size="lg" /></div> :
          <CorrespondenceTable items={overdueQuery.data} />
        )}

        {activeTab === 'upcoming' && (
          upcomingQuery.isLoading ? <div className="flex justify-center py-16"><Spinner size="lg" /></div> :
          <CorrespondenceTable items={upcomingQuery.data} />
        )}

        {activeTab === 'department' && (
          deptQuery.isLoading ? <div className="flex justify-center py-16"><Spinner size="lg" /></div> :
          <DeptTable items={deptQuery.data} />
        )}
      </div>
    </div>
  )
}
