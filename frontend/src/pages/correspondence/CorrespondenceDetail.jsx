import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft, Paperclip, Clock, User, Building2, Calendar,
  CheckCircle2, AlertTriangle, Edit, Trash2, Download, Upload,
  ChevronDown, RefreshCw, Send
} from 'lucide-react'
import { correspondenceService, userService, departmentService } from '../../services'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/ui/Toast'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import { Modal, ConfirmModal } from '../../components/ui/Modal'
import Spinner from '../../components/ui/Spinner'
import { format, formatDistanceToNow } from 'date-fns'
import clsx from 'clsx'

const STATUSES = [
  'pending', 'seen', 'in_progress', 'forwarded', 'awaiting_response',
  'responded', 'completed', 'overdue', 'closed',
]

function Section({ title, children }) {
  return (
    <div className="lux-card p-6">
      <h3 className="text-[12px] font-[700] uppercase tracking-wider mb-5"
        style={{ color: 'var(--text-secondary)' }}>
        {title}
      </h3>
      {children}
    </div>
  )
}

function Field({ label, value, children }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[12.5px] font-[600]" style={{ color: 'var(--text-secondary)' }}>{label}</span>
      {children || <span className="text-[14px]" style={{ color: value ? 'var(--text-primary)' : 'var(--text-tertiary)' }}>
        {value || '—'}
      </span>}
    </div>
  )
}

export default function CorrespondenceDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, isAdmin, canRegisterCorrespondence } = useAuth()
  const { addToast } = useToast()
  const queryClient = useQueryClient()

  const [showAssignModal, setShowAssignModal] = useState(false)
  const [showStatusModal, setShowStatusModal] = useState(false)
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false)
  const [assignData, setAssignData] = useState({ assigned_to: '', note: '' })
  const [statusData, setStatusData] = useState({ status: '', remarks: '' })
  const [commentBody, setCommentBody] = useState('')
  const [snoozing, setSnoozing] = useState(false)
  const commentRef = useRef(null)

  const { data: corr, isLoading } = useQuery({
    queryKey: ['correspondence', id],
    queryFn: () => correspondenceService.get(id),
  })

  // Auto-mark as seen when a pending item is opened
  useEffect(() => {
    if (corr && corr.status === 'pending') {
      correspondenceService.updateStatus(corr.id, { status: 'seen', remarks: 'Auto-marked as seen' })
        .then(() => queryClient.invalidateQueries({ queryKey: ['correspondence', id] }))
        .catch(() => {})
    }
  }, [corr?.id, corr?.status]) // eslint-disable-line react-hooks/exhaustive-deps

  const { data: comments = [], refetch: refetchComments } = useQuery({
    queryKey: ['comments', id],
    queryFn: () => correspondenceService.listComments(id),
    enabled: !!corr,
  })

  const { data: users = [] } = useQuery({
    queryKey: ['users-minimal'],
    queryFn: () => userService.list({ page_size: 200 }),
    select: d => d?.results || d || [],
    enabled: showAssignModal,
  })

  const assignMutation = useMutation({
    mutationFn: (data) => correspondenceService.assign(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['correspondence', id] })
      setShowAssignModal(false)
      addToast({ type: 'success', title: 'Assigned', message: 'Correspondence has been reassigned.' })
    },
    onError: () => addToast({ type: 'error', title: 'Error', message: 'Assignment failed.' }),
  })

  const statusMutation = useMutation({
    mutationFn: (data) => correspondenceService.updateStatus(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['correspondence', id] })
      setShowStatusModal(false)
      addToast({ type: 'success', title: 'Status updated' })
    },
    onError: () => addToast({ type: 'error', title: 'Error', message: 'Status update failed.' }),
  })

  const archiveMutation = useMutation({
    mutationFn: () => correspondenceService.archive(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['correspondence'] })
      addToast({ type: 'success', title: 'Archived' })
      navigate('/correspondence')
    },
  })

  const uploadMutation = useMutation({
    mutationFn: (file) => correspondenceService.uploadAttachment(id, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['correspondence', id] })
      addToast({ type: 'success', title: 'File uploaded' })
    },
    onError: () => addToast({ type: 'error', title: 'Upload failed', message: 'File may be too large or unsupported.' }),
  })

  const deleteAttachmentMutation = useMutation({
    mutationFn: (attId) => correspondenceService.deleteAttachment(id, attId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['correspondence', id] })
      addToast({ type: 'success', title: 'Attachment removed' })
    },
  })

  const addCommentMutation = useMutation({
    mutationFn: (body) => correspondenceService.addComment(id, body),
    onSuccess: () => {
      setCommentBody('')
      refetchComments()
    },
    onError: () => addToast({ type: 'error', title: 'Could not post comment' }),
  })

  const deleteCommentMutation = useMutation({
    mutationFn: (cid) => correspondenceService.deleteComment(id, cid),
    onSuccess: () => refetchComments(),
  })

  const snoozeMutation = useMutation({
    mutationFn: (days) => correspondenceService.snooze(id, days),
    onSuccess: (_, days) => {
      addToast({ type: 'success', title: `Reminder set`, message: `You'll be reminded in ${days} day${days !== 1 ? 's' : ''}.` })
      setSnoozing(false)
    },
    onError: () => addToast({ type: 'error', title: 'Could not set reminder' }),
  })

  const handleCommentSubmit = (e) => {
    e.preventDefault()
    if (!commentBody.trim()) return
    addCommentMutation.mutate(commentBody.trim())
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (file) uploadMutation.mutate(file)
    e.target.value = ''
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Spinner size="lg" />
      </div>
    )
  }

  if (!corr) {
    return (
      <div className="text-center py-24">
        <p style={{ color: 'var(--text-secondary)' }}>Correspondence not found.</p>
        <Button variant="ghost" className="mt-3" onClick={() => navigate('/correspondence')}>
          Back to list
        </Button>
      </div>
    )
  }

  const canEdit = isAdmin || canRegisterCorrespondence || corr.created_by?.id === user?.id
  const canAssign = isAdmin || canRegisterCorrespondence

  return (
    <div className="space-y-5 animate-fade-in max-w-5xl mx-auto">
      {/* Back + Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3">
          <button
            onClick={() => navigate(-1)}
            className="lux-btn lux-btn-ghost lux-btn-sm mt-0.5 px-2"
          >
            <ArrowLeft size={15} />
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[12.5px] font-[700] font-mono tracking-wide px-2 py-0.5 rounded-lg cursor-pointer hover:opacity-80 transition-opacity"
                style={{ background: 'var(--bg-tinted-blue)', color: 'var(--accent-blue)' }}
                title="Click to copy ID"
                onClick={() => {
                  navigator.clipboard.writeText(corr.correspondence_id)
                  addToast({ type: 'success', title: 'Copied', message: `${corr.correspondence_id} copied to clipboard` })
                }}>
                {corr.correspondence_id}
              </span>
              <Badge value={corr.priority} dot />
              <Badge value={corr.status} />
              {corr.is_archived && (
                <span className="text-[11px] font-[600] uppercase tracking-widest px-2 py-0.5 rounded-lg"
                  style={{ background: 'var(--border-subtle)', color: 'var(--text-tertiary)' }}>
                  Archived
                </span>
              )}
            </div>
            <h1 className="text-[19px] font-[600] tracking-[-0.01em] mt-2 max-w-xl"
              style={{ color: 'var(--text-primary)' }}>
              {corr.subject}
            </h1>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {canAssign && (
            <Button size="sm" variant="secondary" onClick={() => setShowAssignModal(true)}>
              <User size={12} /> Assign
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={() => {
            setStatusData({ status: corr.status, remarks: '' })
            setShowStatusModal(true)
          }}>
            <RefreshCw size={12} /> Status
          </Button>
          {canEdit && (
            <Link to={`/correspondence/${id}/edit`} className="lux-btn lux-btn-secondary lux-btn-sm">
              <Edit size={12} /> Edit
            </Link>
          )}
          {canEdit && !corr.is_archived && (
            <Button size="sm" variant="danger" onClick={() => setShowArchiveConfirm(true)}>
              Archive
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-5">
          {/* Details */}
          <Section title="Correspondence Details">
            <div className="grid grid-cols-2 gap-x-6 gap-y-4">
              <Field label="From / Sender">
                {corr.sender ? (
                  <Link to={`/correspondence?search=${encodeURIComponent(corr.sender)}`}
                    className="text-[13.5px] no-underline hover:underline"
                    style={{ color: 'var(--accent-blue)' }}>
                    {corr.sender}
                  </Link>
                ) : <span className="text-[13.5px]" style={{ color: 'var(--text-tertiary)' }}>—</span>}
              </Field>
              <Field label="Reference Number" value={corr.reference_number} />
              <Field label="Type"><Badge value={corr.correspondence_type} /></Field>
              <Field label="Directorate">
                {corr.directorate_detail?.name ? (
                  <Link to={`/correspondence?directorate=${corr.directorate_detail?.id || ''}`}
                    className="text-[13.5px] no-underline hover:underline"
                    style={{ color: 'var(--accent-blue)' }}>
                    {corr.directorate_detail.name}
                  </Link>
                ) : <span className="text-[13.5px]" style={{ color: 'var(--text-tertiary)' }}>—</span>}
              </Field>
              <Field label="Division">
                {corr.division_detail?.name ? (
                  <span className="text-[13.5px]" style={{ color: 'var(--text-primary)' }}>
                    {corr.division_detail.name}
                  </span>
                ) : <span className="text-[13.5px]" style={{ color: 'var(--text-tertiary)' }}>—</span>}
              </Field>
              <Field label="Date Received">
                <span className="text-[13.5px]" style={{ color: 'var(--text-primary)' }}>
                  {corr.date_received ? format(new Date(corr.date_received), 'dd MMMM yyyy') : '—'}
                </span>
              </Field>
              <Field label="Due Date">
                {corr.due_date ? (
                  <Link to="/correspondence?view=calendar"
                    className="text-[13.5px] font-[500] no-underline hover:underline"
                    style={{ color: corr.is_overdue ? 'var(--accent-red)' : 'var(--accent-blue)' }}>
                    {format(new Date(corr.due_date), 'dd MMMM yyyy')}
                    {corr.is_overdue && ' ⚠️'}
                  </Link>
                ) : <span className="text-[13.5px]" style={{ color: 'var(--text-tertiary)' }}>—</span>}
              </Field>
              {corr.meeting_date && (
                <Field label="Meeting Date">
                  <Link to="/correspondence?view=calendar"
                    className="text-[13.5px] no-underline hover:underline"
                    style={{ color: 'var(--accent-indigo)' }}>
                    {format(new Date(corr.meeting_date), 'dd MMMM yyyy, h:mm a')}
                  </Link>
                </Field>
              )}
              {corr.venue && (
                <Field label="Venue" value={corr.venue} />
              )}
              <Field label="Current Assignee">
                {(() => {
                  const active = (corr.assignments || []).find(a => a.is_active)
                  return active?.assigned_to_name ? (
                    <Link to={`/correspondence?search=${encodeURIComponent(active.assigned_to_name)}`}
                      className="text-[13.5px] no-underline hover:underline"
                      style={{ color: 'var(--accent-blue)' }}>
                      {active.assigned_to_name}
                    </Link>
                  ) : <span className="text-[13.5px]" style={{ color: 'var(--text-tertiary)' }}>Unassigned</span>
                })()}
              </Field>
            </div>

            {corr.action_required && (
              <div className="mt-4 pt-4 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <Field label="Action Required" />
                <p className="mt-1 text-[13.5px] leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                  {corr.action_required}
                </p>
              </div>
            )}

            {corr.remarks && (
              <div className="mt-4 pt-4 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <Field label="Remarks" />
                <p className="mt-1 text-[13.5px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {corr.remarks}
                </p>
              </div>
            )}
          </Section>

          {/* Attachments */}
          <Section title={`Attachments (${(corr.attachments || []).length})`}>
            <div className="space-y-2">
              {(corr.attachments || []).map(att => (
                <div key={att.id}
                  className="flex items-center justify-between px-3 py-2.5 rounded-[12px]"
                  style={{ background: 'var(--bg-surface-alt)' }}>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Paperclip size={13} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
                    <div className="min-w-0">
                      <a href={att.file_url || att.file} download target="_blank" rel="noreferrer"
                        className="text-[13px] font-[500] truncate block no-underline hover:underline"
                        style={{ color: 'var(--accent-blue)' }}>
                        {att.original_filename}
                      </a>
                      <p className="text-[11.5px]" style={{ color: 'var(--text-tertiary)' }}>
                        {att.file_size_display || `${(att.file_size / 1024).toFixed(1)} KB`} · {att.content_type}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <a href={att.file_url || att.file} download target="_blank" rel="noreferrer"
                      className="lux-btn lux-btn-ghost lux-btn-sm px-2">
                      <Download size={12} />
                    </a>
                    {canEdit && (
                      <button
                        onClick={() => deleteAttachmentMutation.mutate(att.id)}
                        className="lux-btn lux-btn-ghost lux-btn-sm px-2"
                        style={{ color: 'var(--accent-red)' }}>
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {!(corr.attachments || []).length && (
                <p className="text-[13px] text-center py-4" style={{ color: 'var(--text-tertiary)' }}>
                  No files attached
                </p>
              )}
            </div>
            {canEdit && (
              <label className="lux-btn lux-btn-secondary lux-btn-sm mt-3 cursor-pointer inline-flex">
                <Upload size={12} />
                {uploadMutation.isPending ? 'Uploading…' : 'Upload File'}
                <input type="file" className="sr-only" onChange={handleFileChange}
                  disabled={uploadMutation.isPending} />
              </label>
            )}
          </Section>

          {/* Status Timeline */}
          <Section title="Status History">
            {(corr.status_logs || []).length === 0 ? (
              <p className="text-[13px]" style={{ color: 'var(--text-tertiary)' }}>No status changes recorded.</p>
            ) : (
              <div className="space-y-3">
                {[...corr.status_logs].reverse().map((log, i) => (
                  <div key={log.id} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0"
                        style={{ background: 'var(--bg-tinted-blue)' }}>
                        <CheckCircle2 size={13} style={{ color: 'var(--accent-blue)' }} />
                      </div>
                      {i < corr.status_logs.length - 1 && (
                        <div className="w-px flex-1 mt-1" style={{ background: 'var(--border-subtle)' }} />
                      )}
                    </div>
                    <div className="pb-3 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge value={log.new_status} />
                        {log.previous_status && (
                          <>
                            <span className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>from</span>
                            <Badge value={log.previous_status} />
                          </>
                        )}
                      </div>
                      <p className="text-[12px] mt-1" style={{ color: 'var(--text-tertiary)' }}>
                        {log.changed_by_name} · {formatDistanceToNow(new Date(log.changed_at), { addSuffix: true })}
                      </p>
                      {log.remarks && (
                        <p className="text-[12.5px] mt-1" style={{ color: 'var(--text-secondary)' }}>
                          "{log.remarks}"
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Section>

          {/* Comments */}
          <Section title={`Discussion (${comments.length})`}>
            <div className="space-y-3 mb-4">
              {comments.length === 0 && (
                <p className="text-[13px]" style={{ color: 'var(--text-tertiary)' }}>
                  No comments yet. Start the conversation.
                </p>
              )}
              {comments.map(c => (
                <div key={c.id} className="flex gap-3 group">
                  <div className="w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center text-[11px] font-[600] text-white"
                    style={{ background: 'var(--accent-blue)' }}>
                    {c.author_initials || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[12.5px] font-[600]" style={{ color: 'var(--text-primary)' }}>
                        {c.author_name}
                      </span>
                      <span className="text-[11.5px]" style={{ color: 'var(--text-tertiary)' }}>
                        {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
                      </span>
                      {c.is_own && (
                        <button
                          onClick={() => deleteCommentMutation.mutate(c.id)}
                          className="ml-auto opacity-0 group-hover:opacity-60 hover:!opacity-100 text-[11px] transition-opacity"
                          style={{ color: 'var(--accent-red)' }}
                          title="Delete comment"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                    <p className="text-[13px] mt-0.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {c.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={handleCommentSubmit} className="flex gap-2 mt-3 pt-3 border-t"
              style={{ borderColor: 'var(--border-subtle)' }}>
              <textarea
                ref={commentRef}
                value={commentBody}
                onChange={e => setCommentBody(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleCommentSubmit(e) } }}
                placeholder="Add a comment… (Enter to send, Shift+Enter for newline)"
                rows={2}
                className="lux-input resize-none flex-1 py-2 text-[13px]"
              />
              <button
                type="submit"
                disabled={!commentBody.trim() || addCommentMutation.isPending}
                className="lux-btn lux-btn-primary lux-btn-sm px-3 self-end"
              >
                <Send size={13} />
              </button>
            </form>
          </Section>
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          {/* Meta */}
          <Section title="Record Info">
            <div className="space-y-3">
              <Field label="Logged By" value={corr.created_by_name} />
              <Field label="Date Logged">
                <span className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
                  {corr.created_at ? formatDistanceToNow(new Date(corr.created_at), { addSuffix: true }) : '—'}
                </span>
              </Field>
              <Field label="Last Updated">
                <span className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
                  {corr.updated_at ? formatDistanceToNow(new Date(corr.updated_at), { addSuffix: true }) : '—'}
                </span>
              </Field>
            </div>
          </Section>

          {/* Current Assignment */}
          <Section title="Assignment">
            {corr.active_assignment ? (
              <div className="space-y-2">
                <Field label="Assigned To" value={corr.active_assignment.assigned_to_name} />
                <Field label="Assigned By" value={corr.active_assignment.assigned_by_name} />
                {corr.active_assignment.assigned_to_department_name && (
                  <Field label="Department" value={corr.active_assignment.assigned_to_department_name} />
                )}
                {corr.active_assignment.note && (
                  <Field label="Note" value={corr.active_assignment.note} />
                )}
              </div>
            ) : (
              <p className="text-[13px]" style={{ color: 'var(--text-tertiary)' }}>Not yet assigned</p>
            )}
          </Section>

          {/* Recipients */}
          {((corr.individual_recipients_detail?.length > 0) || (corr.recipient_groups?.length > 0)) && (
            <Section title="Notified Recipients">
              {corr.recipient_groups?.length > 0 && (
                <div className="mb-3">
                  <p className="text-[11.5px] font-[600] mb-2" style={{ color: 'var(--text-tertiary)' }}>Groups</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    {corr.recipient_groups.map(g => (
                      <span key={g} style={{
                        padding: '3px 9px', borderRadius: 20, fontSize: 12, fontWeight: 600,
                        background: 'rgba(88,86,214,0.09)', color: 'var(--accent-indigo)',
                        border: '1px solid rgba(88,86,214,0.18)',
                      }}>
                        {g === 'general' ? 'General Staff' : g === 'senior' ? 'Senior Staff' : 'Junior Staff'}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {corr.individual_recipients_detail?.length > 0 && (
                <div>
                  <p className="text-[11.5px] font-[600] mb-2" style={{ color: 'var(--text-tertiary)' }}>Individuals</p>
                  <div className="space-y-1.5">
                    {corr.individual_recipients_detail.map(u => (
                      <div key={u.id} className="flex items-center gap-2">
                        <div style={{
                          width: 24, height: 24, borderRadius: '50%', flexShrink: 0,
                          background: 'var(--bg-tinted-blue)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 9, fontWeight: 700, color: 'var(--accent-blue)',
                        }}>
                          {u.initials || u.full_name?.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--text-primary)', margin: 0 }}>{u.full_name}</p>
                          <p style={{ fontSize: 11, color: 'var(--text-tertiary)', margin: 0 }}>{u.directorate_name || ''}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Section>
          )}

          {/* Snooze / Remind me */}
          <Section title="Remind Me">
            {snoozing ? (
              <div className="space-y-2">
                <p className="text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
                  Set a personal reminder in:
                </p>
                <div className="flex flex-wrap gap-2">
                  {[1, 2, 3, 7, 14].map(d => (
                    <button
                      key={d}
                      onClick={() => snoozeMutation.mutate(d)}
                      disabled={snoozeMutation.isPending}
                      className="lux-btn lux-btn-secondary lux-btn-sm text-[12px]"
                    >
                      {d === 1 ? 'Tomorrow' : d === 7 ? '1 week' : d === 14 ? '2 weeks' : `${d} days`}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setSnoozing(false)}
                  className="text-[12px] mt-1"
                  style={{ color: 'var(--text-tertiary)' }}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setSnoozing(true)}
                className="lux-btn lux-btn-secondary lux-btn-sm w-full justify-center"
              >
                🔔 Remind me later
              </button>
            )}
          </Section>
        </div>
      </div>

      {/* Assign Modal */}
      <Modal
        isOpen={showAssignModal}
        onClose={() => setShowAssignModal(false)}
        title="Assign Correspondence"
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowAssignModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              loading={assignMutation.isPending}
              disabled={!assignData.assigned_to}
              onClick={() => assignMutation.mutate(assignData)}
            >
              Assign
            </Button>
          </>
        }
      >
        <div className="space-y-4 py-2">
          <div>
            <label className="text-[13px] font-[500] block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Assign to *
            </label>
            <select
              className="lux-input"
              value={assignData.assigned_to}
              onChange={e => setAssignData(d => ({ ...d, assigned_to: e.target.value }))}
            >
              <option value="">Select person…</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>{u.full_name} — {u.directorate_name || 'No directorate'}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[13px] font-[500] block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Note (optional)
            </label>
            <textarea
              className="lux-textarea"
              rows={3}
              value={assignData.note}
              onChange={e => setAssignData(d => ({ ...d, note: e.target.value }))}
              placeholder="Assignment instructions or context…"
            />
          </div>
        </div>
      </Modal>

      {/* Status Modal */}
      <Modal
        isOpen={showStatusModal}
        onClose={() => setShowStatusModal(false)}
        title="Update Status"
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowStatusModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              loading={statusMutation.isPending}
              disabled={!statusData.status || statusData.status === corr?.status}
              onClick={() => statusMutation.mutate(statusData)}
            >
              Update
            </Button>
          </>
        }
      >
        <div className="space-y-4 py-2">
          <div>
            <label className="text-[13px] font-[500] block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              New Status *
            </label>
            <select
              className="lux-input"
              value={statusData.status}
              onChange={e => setStatusData(d => ({ ...d, status: e.target.value }))}
            >
              {STATUSES.map(s => (
                <option key={s} value={s}>{s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[13px] font-[500] block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Remarks (optional)
            </label>
            <textarea
              className="lux-textarea"
              rows={3}
              value={statusData.remarks}
              onChange={e => setStatusData(d => ({ ...d, remarks: e.target.value }))}
              placeholder="Add context for this status change…"
            />
          </div>
        </div>
      </Modal>

      {/* Archive Confirm */}
      <ConfirmModal
        isOpen={showArchiveConfirm}
        onClose={() => setShowArchiveConfirm(false)}
        onConfirm={() => archiveMutation.mutate()}
        title="Archive Correspondence"
        message="This will move the correspondence to the archive. It can still be viewed but will be hidden from the main list."
        confirmText="Archive"
        danger
        loading={archiveMutation.isPending}
      />
    </div>
  )
}
