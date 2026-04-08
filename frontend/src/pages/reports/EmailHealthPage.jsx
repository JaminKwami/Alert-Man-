import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Mail, CheckCircle, XCircle, Clock, AlertTriangle, RefreshCw, Search, Zap, Activity, Users, BarChart3
} from 'lucide-react'
import { notificationService } from '../../services'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/ui/Toast'
import Button from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import Spinner from '../../components/ui/Spinner'
import { StatCard } from '../../components/ui/Card'

function EmailHealthPage() {
  const { isAdmin } = useAuth()
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [showRunCheckModal, setShowRunCheckModal] = useState(false)
  const [selectedCheck, setSelectedCheck] = useState(null)
  const [lastRunResult, setLastRunResult] = useState(null)

  const { data: summary, isLoading: summaryLoading } = useQuery({
    queryKey: ['email-health-summary'],
    queryFn: () => notificationService.getEmailHealthSummary(),
    enabled: isAdmin,
  })

  const { data: healthChecks, isLoading: checksLoading } = useQuery({
    queryKey: ['email-health-checks', search, statusFilter, typeFilter],
    queryFn: () => notificationService.getEmailHealthChecks({
      search: search || undefined,
      status: statusFilter || undefined,
      recipient_type: typeFilter || undefined,
    }),
    enabled: isAdmin,
  })

  const runCheckMutation = useMutation({
    mutationFn: () => notificationService.runEmailHealthCheck(),
    onSuccess: (data) => {
      setShowRunCheckModal(false)
      setLastRunResult(data)
      queryClient.invalidateQueries({ queryKey: ['email-health-summary'] })
      queryClient.invalidateQueries({ queryKey: ['email-health-checks'] })
      if (data.failed > 0) {
        addToast({ type: 'error', title: `Health check: ${data.failed} email(s) failed`, message: 'See the failures section below.' })
      } else {
        addToast({ type: 'success', title: `Health check passed — all ${data.successful} emails delivered` })
      }
    },
    onError: (err) => {
      addToast({ type: 'error', title: 'Health check failed', message: err?.response?.data?.detail })
    },
  })

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertTriangle size={32} className="mx-auto mb-3" style={{ color: 'var(--text-tertiary)' }} />
          <p className="text-[14px] font-[500]" style={{ color: 'var(--text-primary)' }}>Access Restricted</p>
          <p className="text-[13px] mt-1" style={{ color: 'var(--text-secondary)' }}>Only administrators can view email health monitoring.</p>
        </div>
      </div>
    )
  }

  const statusBadge = (status) => {
    if (status === 'success') return (
      <span className="inline-flex items-center gap-1 text-[11.5px] font-[600] px-2 py-0.5 rounded-lg"
        style={{ color: 'var(--accent-green)', background: 'var(--accent-green-bg)' }}>
        <CheckCircle size={11} /> Success
      </span>
    )
    if (status === 'failure') return (
      <span className="inline-flex items-center gap-1 text-[11.5px] font-[600] px-2 py-0.5 rounded-lg"
        style={{ color: 'var(--accent-red)', background: 'var(--accent-red-bg)' }}>
        <XCircle size={11} /> Failed
      </span>
    )
    return (
      <span className="inline-flex items-center gap-1 text-[11.5px] font-[600] px-2 py-0.5 rounded-lg"
        style={{ color: 'var(--accent-orange)', background: 'var(--accent-orange-bg)' }}>
        <Clock size={11} /> Pending
      </span>
    )
  }

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-[600] tracking-[-0.02em]" style={{ color: 'var(--text-primary)' }}>
            Email Health
          </h1>
          <p className="text-[13px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Monitor email delivery status for all recipients
            {summary?.last_check_date && (
              <span style={{ color: 'var(--text-tertiary)' }}>
                {' '}· Last check: {new Date(summary.last_check_date).toLocaleString()}
              </span>
            )}
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setShowRunCheckModal(true)} disabled={runCheckMutation.isPending}>
          <Zap size={13} /> Run Health Check
        </Button>
      </div>

      {/* Summary Cards */}
      {summaryLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="lux-card p-[18px]">
              <div className="h-16 lux-skeleton rounded-lg" />
            </div>
          ))}
        </div>
      ) : summary ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard
            label="Total Recipients"
            value={summary.total_recipients}
            icon={<Users size={16} style={{ color: 'var(--accent-blue)' }} />}
            iconStyle={{ background: 'var(--accent-blue-bg)' }}
          />
          <StatCard
            label="Healthy"
            value={summary.healthy_recipients}
            icon={<CheckCircle size={16} style={{ color: 'var(--accent-green)' }} />}
            iconStyle={{ background: 'var(--accent-green-bg)' }}
          />
          <div
            className={summary.unhealthy_recipients > 0 ? 'cursor-pointer' : ''}
            onClick={() => summary.unhealthy_recipients > 0 && setStatusFilter('failure')}
            title={summary.unhealthy_recipients > 0 ? 'Click to filter failed checks' : ''}
          >
            <StatCard
              label="Unhealthy"
              value={summary.unhealthy_recipients}
              icon={<XCircle size={16} style={{ color: 'var(--accent-red)' }} />}
              iconStyle={{ background: 'var(--accent-red-bg)' }}
            />
          </div>
          <StatCard
            label="Health Score"
            value={`${summary.health_percentage}%`}
            hint={summary.health_percentage >= 90 ? 'Excellent' : summary.health_percentage >= 70 ? 'Good' : 'Needs attention'}
            icon={<BarChart3 size={16} style={{ color: 'var(--accent-indigo)' }} />}
            iconStyle={{ background: 'var(--accent-indigo-bg)' }}
          />
        </div>
      ) : null}

      {/* Failure alert banner — shown when any recipient is unhealthy */}
      {summary?.unhealthy_recipients > 0 && (
        <div className="flex items-start gap-3 px-4 py-3 rounded-[14px]"
          style={{ background: 'var(--accent-red-bg)', border: '0.5px solid var(--accent-red)' }}>
          <XCircle size={16} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--accent-red)' }} />
          <div>
            <p className="text-[13px] font-[600]" style={{ color: 'var(--accent-red)' }}>
              {summary.unhealthy_recipients} recipient{summary.unhealthy_recipients !== 1 ? 's' : ''} failed email delivery
            </p>
            <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Filter by "Failed" in the table below to see which addresses need attention.
            </p>
          </div>
        </div>
      )}

      {/* Last run failures — shown immediately after running a check */}
      {lastRunResult?.failed > 0 && (
        <div className="lux-card overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-3 border-b" style={{ borderColor: 'var(--border-subtle)', background: 'var(--accent-red-bg)' }}>
            <XCircle size={15} style={{ color: 'var(--accent-red)' }} />
            <p className="text-[13px] font-[600]" style={{ color: 'var(--accent-red)' }}>
              {lastRunResult.failed} of {lastRunResult.total} emails failed in the last check
            </p>
            <button className="ml-auto text-[12px]" style={{ color: 'var(--text-tertiary)' }}
              onClick={() => setLastRunResult(null)}>Dismiss</button>
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {lastRunResult.failures.map((f, i) => (
              <div key={i} className="flex items-start gap-3 px-4 py-3">
                <XCircle size={14} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--accent-red)' }} />
                <div className="min-w-0">
                  <p className="text-[13px] font-[500]" style={{ color: 'var(--text-primary)' }}>{f.name}</p>
                  <p className="text-[12px]" style={{ color: 'var(--accent-blue)' }}>{f.email}</p>
                  <p className="text-[11.5px] mt-0.5" style={{ color: 'var(--accent-red)' }}>{f.error}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters + Table */}
      <div className="lux-card overflow-hidden">
        {/* Filter bar */}
        <div className="flex flex-col sm:flex-row gap-3 p-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-tertiary)' }} />
            <input
              type="text"
              placeholder="Search by name or email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="lux-input pl-9 h-9 text-[13.5px]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="lux-select h-9 text-[13.5px] w-full sm:w-40"
          >
            <option value="">All Statuses</option>
            <option value="success">Successful</option>
            <option value="failure">Failed</option>
            <option value="pending">Pending</option>
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="lux-select h-9 text-[13.5px] w-full sm:w-48"
          >
            <option value="">All Types</option>
            <option value="User">System Users</option>
            <option value="Alert Recipient">Alert Recipients</option>
          </select>
        </div>

        {/* Table */}
        {checksLoading ? (
          <div className="flex items-center justify-center py-16"><Spinner size="lg" /></div>
        ) : !healthChecks?.length ? (
          <div className="flex flex-col items-center py-16 text-center">
            <Mail size={32} className="mb-3" style={{ color: 'var(--text-tertiary)' }} />
            <p className="text-[14px] font-[500]" style={{ color: 'var(--text-primary)' }}>No health checks found</p>
            <p className="text-[13px] mt-1 mb-4" style={{ color: 'var(--text-secondary)' }}>
              Run your first check to monitor email delivery.
            </p>
            <Button variant="primary" size="sm" onClick={() => setShowRunCheckModal(true)}>
              <Zap size={13} /> Run Health Check
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="lux-table">
              <thead>
                <tr>
                  <th>Recipient</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Last Success</th>
                  <th>Test Date</th>
                </tr>
              </thead>
              <tbody>
                {healthChecks.map((check) => (
                  <tr key={check.id} className="cursor-pointer" onClick={() => setSelectedCheck(check)}>
                    <td>
                      <p className="text-[13px] font-[500]" style={{ color: 'var(--text-primary)' }}>
                        {check.recipient_name}
                      </p>
                      <p className="text-[12px]" style={{ color: 'var(--accent-blue)' }}>
                        {check.recipient_email}
                      </p>
                    </td>
                    <td>
                      <span className="text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
                        {check.recipient_type}
                      </span>
                    </td>
                    <td>
                      {statusBadge(check.status)}
                      {check.error_message && (
                        <p className="text-[11px] mt-0.5 max-w-[180px] truncate" style={{ color: 'var(--accent-red)' }}
                          title={check.error_message}>
                          {check.error_message}
                        </p>
                      )}
                    </td>
                    <td>
                      {check.last_successful_at ? (
                        <>
                          <p className="text-[12.5px]" style={{ color: 'var(--text-primary)' }}>
                            {new Date(check.last_successful_at).toLocaleDateString()}
                          </p>
                          <p className="text-[11.5px]" style={{ color: 'var(--text-tertiary)' }}>
                            {check.days_since_last_success}d ago
                          </p>
                        </>
                      ) : (
                        <span className="text-[12.5px]" style={{ color: 'var(--text-tertiary)' }}>Never</span>
                      )}
                    </td>
                    <td>
                      <p className="text-[12.5px]" style={{ color: 'var(--text-primary)' }}>
                        {new Date(check.test_sent_at).toLocaleDateString()}
                      </p>
                      <p className="text-[11.5px]" style={{ color: 'var(--text-tertiary)' }}>
                        {new Date(check.test_sent_at).toLocaleTimeString()}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Run Check Modal */}
      <Modal
        isOpen={showRunCheckModal}
        onClose={() => setShowRunCheckModal(false)}
        title="Run Email Health Check"
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowRunCheckModal(false)}>Cancel</Button>
            <Button variant="primary" loading={runCheckMutation.isPending} onClick={() => runCheckMutation.mutate()}>
              <Zap size={13} /> Run Check
            </Button>
          </>
        }
      >
        <div className="space-y-4 py-1">
          <p className="text-[14px]" style={{ color: 'var(--text-secondary)' }}>
            This will send test emails to all active staff and alert recipients to verify delivery.
            The process may take a few minutes.
          </p>
          <div className="flex items-start gap-3 px-4 py-3 rounded-[14px]"
            style={{ background: 'var(--accent-orange-bg)', border: '0.5px solid var(--accent-orange)' }}>
            <AlertTriangle size={15} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--accent-orange)' }} />
            <p className="text-[13px]" style={{ color: 'var(--text-primary)' }}>
              Recipients will receive a test email. Admins will be notified of any delivery failures.
            </p>
          </div>
        </div>
      </Modal>

      {/* Detail Modal */}
      {selectedCheck && (
        <Modal
          isOpen={!!selectedCheck}
          onClose={() => setSelectedCheck(null)}
          title="Health Check Details"
          footer={
            <Button variant="ghost" onClick={() => setSelectedCheck(null)}>Close</Button>
          }
        >
          <div className="space-y-4 py-1">
            <div>
              <p className="text-[12px] font-[600] uppercase tracking-widest mb-1" style={{ color: 'var(--text-tertiary)' }}>Recipient</p>
              <p className="text-[14px] font-[500]" style={{ color: 'var(--text-primary)' }}>{selectedCheck.recipient_name}</p>
              <p className="text-[13px]" style={{ color: 'var(--accent-blue)' }}>{selectedCheck.recipient_email}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[12px] font-[600] uppercase tracking-widest mb-1" style={{ color: 'var(--text-tertiary)' }}>Type</p>
                <p className="text-[13.5px]" style={{ color: 'var(--text-primary)' }}>{selectedCheck.recipient_type}</p>
              </div>
              <div>
                <p className="text-[12px] font-[600] uppercase tracking-widest mb-1" style={{ color: 'var(--text-tertiary)' }}>Status</p>
                {statusBadge(selectedCheck.status)}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[12px] font-[600] uppercase tracking-widest mb-1" style={{ color: 'var(--text-tertiary)' }}>Test Date</p>
                <p className="text-[13.5px]" style={{ color: 'var(--text-primary)' }}>{new Date(selectedCheck.test_sent_at).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-[12px] font-[600] uppercase tracking-widest mb-1" style={{ color: 'var(--text-tertiary)' }}>Last Success</p>
                <p className="text-[13.5px]" style={{ color: 'var(--text-primary)' }}>
                  {selectedCheck.last_successful_at ? new Date(selectedCheck.last_successful_at).toLocaleString() : 'Never'}
                </p>
              </div>
            </div>
            {selectedCheck.error_message && (
              <div>
                <p className="text-[12px] font-[600] uppercase tracking-widest mb-1" style={{ color: 'var(--text-tertiary)' }}>Error</p>
                <p className="text-[13px] px-3 py-2 rounded-[10px]"
                  style={{ color: 'var(--accent-red)', background: 'var(--accent-red-bg)' }}>
                  {selectedCheck.error_message}
                </p>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}

export default EmailHealthPage
