import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { ArrowLeft, Users, User, X, Search } from 'lucide-react'
import { correspondenceService, departmentService, userService } from '../../services'
import { useToast } from '../../components/ui/Toast'
import Button from '../../components/ui/Button'
import { Input, Textarea, Select } from '../../components/ui/Input'

const TYPE_OPTIONS = [
  { value: '', label: 'Select typeâ€¦' },
  { value: 'letter', label: 'Letter' },
  { value: 'memo', label: 'Memo' },
  { value: 'meeting_notice', label: 'Meeting Notice' },
  { value: 'request', label: 'Request' },
  { value: 'invitation', label: 'Invitation' },
  { value: 'internal', label: 'Internal Communication' },
  { value: 'other', label: 'Other' },
]

const PRIORITY_OPTIONS = [
  { value: 'normal', label: 'Normal' },
  { value: 'low', label: 'Low' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
]

const STAFF_GROUPS = [
  { value: 'general', label: 'General Staff', description: 'All general-grade staff members' },
  { value: 'senior', label: 'Senior Staff', description: 'Senior-grade staff members' },
  { value: 'junior', label: 'Junior Staff', description: 'Junior-grade staff members' },
]

function RecipientPill({ name, onRemove }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 10px 3px 8px', borderRadius: 20, fontSize: 12.5, fontWeight: 500,
      background: 'rgba(0,122,255,0.08)', color: 'var(--accent-blue)',
      border: '1px solid rgba(0,122,255,0.18)',
    }}>
      <User size={11} />
      {name}
      <button type="button" onClick={onRemove} style={{
        lineHeight: 1, background: 'none', border: 'none', cursor: 'pointer',
        color: 'inherit', padding: 0, marginLeft: 2,
      }} aria-label={`Remove ${name}`}>
        <X size={11} />
      </button>
    </span>
  )
}

function StaffPicker({ selectedIds, onToggle, directorateId }) {
  const [query, setQuery] = useState('')
  const { data: usersData } = useQuery({
    queryKey: ['users-for-picker', directorateId],
    queryFn: () => userService.list({ page_size: 300, ...(directorateId ? { directorate: directorateId } : {}) }),
    select: d => d?.results || d || [],
  })
  const users = (usersData || []).filter(u =>
    u.full_name.toLowerCase().includes(query.toLowerCase()) ||
    (u.staff_id || '').toLowerCase().includes(query.toLowerCase())
  )
  return (
    <div style={{ border: '1px solid var(--border-default)', borderRadius: 10, overflow: 'hidden', background: 'var(--bg-surface)' }}>
      <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: 8 }}>
        <Search size={13} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
        <input value={query} onChange={e => setQuery(e.target.value)}
          placeholder="Search by name or staff IDâ€¦"
          style={{ flex: 1, border: 'none', outline: 'none', fontSize: 13, background: 'transparent', color: 'var(--text-primary)' }} />
      </div>
      <div style={{ maxHeight: 220, overflowY: 'auto' }}>
        {users.length === 0 ? (
          <p style={{ padding: '12px 14px', fontSize: 12.5, color: 'var(--text-tertiary)', margin: 0 }}>
            {query ? 'No staff match that search.' : 'No staff found.'}
          </p>
        ) : users.map(u => {
          const selected = selectedIds.includes(u.id)
          return (
            <button key={u.id} type="button" onClick={() => onToggle(u)} style={{
              width: '100%', display: 'flex', alignItems: 'center', gap: 10,
              padding: '8px 12px', border: 'none',
              borderBottom: '1px solid var(--border-subtle)',
              background: selected ? 'rgba(0,122,255,0.05)' : 'transparent',
              cursor: 'pointer', textAlign: 'left',
            }}>
              <div style={{
                width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                background: selected ? 'var(--accent-blue)' : 'var(--bg-elevated)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 10, fontWeight: 700, color: selected ? '#fff' : 'var(--text-secondary)',
              }}>
                {(u.initials || u.full_name.substring(0, 2)).toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{u.full_name}</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-tertiary)' }}>
                  {[u.staff_id, u.staff_grade ? `${u.staff_grade} staff` : null, u.directorate_name].filter(Boolean).join(' Â· ')}
                </div>
              </div>
              {selected && (
                <div style={{ width: 16, height: 16, borderRadius: '50%', background: 'var(--accent-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <svg width="9" height="7" viewBox="0 0 9 7" fill="none"><path d="M1 3.5L3.5 6L8 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </div>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default function NewCorrespondence() {
  const navigate = useNavigate()
  const { addToast } = useToast()
  const queryClient = useQueryClient()

  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: { priority: 'normal' }
  })

  const selectedDirectorate = watch('directorate')

  const [selectedUsers, setSelectedUsers] = useState([])
  const [selectedGroups, setSelectedGroups] = useState([])
  const [showStaffPicker, setShowStaffPicker] = useState(false)

  const { data: departmentsData } = useQuery({
    queryKey: ['departments'],
    queryFn: () => departmentService.list(),
    select: d => d?.results || d || [],
  })
  const departments = departmentsData || []

  const mutation = useMutation({
    mutationFn: (data) => correspondenceService.create(data),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['correspondence'] })
      addToast({ type: 'success', title: 'Correspondence logged', message: `ID: ${created.correspondence_id}` })
      navigate(`/correspondence/${created.id}`)
    },
    onError: (err) => {
      const msg = err?.response?.data ? JSON.stringify(err.response.data) : 'Please check the form and try again.'
      addToast({ type: 'error', title: 'Could not save', message: msg })
    },
  })

  const toggleUser = (u) => setSelectedUsers(prev =>
    prev.find(x => x.id === u.id) ? prev.filter(x => x.id !== u.id) : [...prev, { id: u.id, full_name: u.full_name }]
  )

  const toggleGroup = (value) => setSelectedGroups(prev =>
    prev.includes(value) ? prev.filter(g => g !== value) : [...prev, value]
  )

  const onSubmit = (values) => {
    const clean = Object.fromEntries(Object.entries(values).filter(([, v]) => v !== '' && v !== undefined))
    clean.individual_recipients = selectedUsers.map(u => u.id)
    clean.recipient_groups = selectedGroups
    mutation.mutate(clean)
  }

  const recipientCount = selectedUsers.length + selectedGroups.length

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="lux-btn lux-btn-ghost lux-btn-sm px-2">
          <ArrowLeft size={15} />
        </button>
        <div>
          <h1 className="text-[20px] font-[600] tracking-[-0.02em]" style={{ color: 'var(--text-primary)' }}>
            New Correspondence
          </h1>
          <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
            Log incoming correspondence and select recipients to notify
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">

        {/* â”€â”€ Core Details â”€â”€ */}
        <div className="lux-card p-6 space-y-5">
          <h2 className="text-[11px] font-[700] uppercase tracking-widest" style={{ color: 'var(--text-tertiary)' }}>
            Correspondence Details
          </h2>

          <Input label="Subject *" {...register('subject', { required: 'Subject is required' })}
            error={errors.subject?.message} placeholder="Brief description of the correspondence" />

          <div className="grid grid-cols-2 gap-4">
            <Select label="Type *" {...register('correspondence_type', { required: 'Type is required' })}
              error={errors.correspondence_type?.message} options={TYPE_OPTIONS} />
            <Select label="Priority *" {...register('priority', { required: true })} options={PRIORITY_OPTIONS} />
          </div>

          <Input label="Sender / From *" {...register('sender', { required: 'Sender is required' })}
            error={errors.sender?.message} placeholder="Name, organisation, or department" />

          <div className="grid grid-cols-2 gap-4">
            <Input label="Reference Number" {...register('reference_number')} placeholder="e.g. OAG/REF/2024/001" />
            <Select label="Directorate" {...register('directorate')}
              options={[{ value: '', label: 'Select directorateâ€¦' }, ...departments.map(d => ({ value: d.id, label: d.name }))]} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input type="date" label="Date Received *" {...register('date_received', { required: 'Date received is required' })}
              error={errors.date_received?.message} />
            <Input type="date" label="Due / Response Date" {...register('due_date')} />
          </div>

          <Input type="datetime-local" label="Meeting Date &amp; Time" {...register('meeting_date')}
            hint="For meeting notices and event invitations" />

          <Input label="Venue" {...register('venue')} placeholder="e.g. Conference Room A, Head Office"
            hint="Location for meetings or events" />

          <Textarea label="Action Required" {...register('action_required')} rows={3}
            placeholder="Describe the action needed from recipientsâ€¦" />

          <Textarea label="Remarks" {...register('remarks')} rows={2} placeholder="Any additional notesâ€¦" />
        </div>

        {/* â”€â”€ Recipients â”€â”€ */}
        <div className="lux-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[11px] font-[700] uppercase tracking-widest" style={{ color: 'var(--text-tertiary)' }}>
                Recipients
              </h2>
              <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Who should receive this? Notifications will be sent to their emails.
              </p>
            </div>
            {recipientCount > 0 && (
              <span style={{ fontSize: 11.5, fontWeight: 600, padding: '2px 9px', borderRadius: 20, background: 'rgba(0,122,255,0.1)', color: 'var(--accent-blue)' }}>
                {recipientCount} recipient{recipientCount !== 1 ? 's' : ''}
              </span>
            )}
          </div>

          {/* Staff Groups */}
          <div>
            <p className="text-[12.5px] font-[600] mb-3 flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
              <Users size={13} /> By Staff Group
            </p>
            <div className="flex flex-col gap-2">
              {STAFF_GROUPS.map(group => {
                const checked = selectedGroups.includes(group.value)
                return (
                  <div key={group.value} onClick={() => toggleGroup(group.value)} style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '10px 14px', borderRadius: 10, cursor: 'pointer',
                    border: `1.5px solid ${checked ? 'var(--accent-blue)' : 'var(--border-default)'}`,
                    background: checked ? 'rgba(0,122,255,0.04)' : 'var(--bg-elevated)',
                    transition: 'all 0.15s',
                  }}>
                    <div style={{
                      width: 18, height: 18, borderRadius: 5, flexShrink: 0,
                      border: `2px solid ${checked ? 'var(--accent-blue)' : 'var(--border-default)'}`,
                      background: checked ? 'var(--accent-blue)' : 'transparent',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      transition: 'all 0.15s',
                    }}>
                      {checked && <svg width="9" height="7" viewBox="0 0 9 7" fill="none"><path d="M1 3.5L3.5 6L8 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                    </div>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 600, color: checked ? 'var(--accent-blue)' : 'var(--text-primary)' }}>{group.label}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>
                        {group.description}{selectedDirectorate ? ' in selected directorate' : ' across all directorates'}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Divider */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
            <span style={{ fontSize: 11.5, color: 'var(--text-tertiary)', flexShrink: 0 }}>or add individuals</span>
            <div style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
          </div>

          {/* Individual picker */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-[12.5px] font-[600] flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                <User size={13} /> Individual Staff Members
              </p>
              <button type="button" onClick={() => setShowStaffPicker(o => !o)}
                className="lux-btn lux-btn-ghost lux-btn-sm" style={{ fontSize: 12 }}>
                {showStaffPicker ? 'Hide list' : 'Browse & select'}
              </button>
            </div>

            {selectedUsers.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                {selectedUsers.map(u => <RecipientPill key={u.id} name={u.full_name} onRemove={() => toggleUser(u)} />)}
              </div>
            )}

            {showStaffPicker && (
              <StaffPicker
                selectedIds={selectedUsers.map(u => u.id)}
                onToggle={toggleUser}
                directorateId={selectedDirectorate || null}
              />
            )}

            {!showStaffPicker && selectedUsers.length === 0 && (
              <p style={{ fontSize: 12.5, color: 'var(--text-tertiary)' }}>
                No individuals selected. Click "Browse &amp; select" to add specific staff members.
              </p>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3">
          <Button variant="ghost" type="button" onClick={() => navigate(-1)}>Cancel</Button>
          <Button variant="primary" type="submit" loading={mutation.isPending}>
            Log &amp; Notify Recipients
          </Button>
        </div>
      </form>
    </div>
  )
}
