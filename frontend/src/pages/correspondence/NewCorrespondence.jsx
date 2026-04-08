import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { ArrowLeft, Users, X, Search, Building, Check, User, Users2, Mail } from 'lucide-react'
import { correspondenceService, departmentService, alertRecipientService, staffService, staffGroupService } from '../../services'
import { useToast } from '../../components/ui/Toast'
import Button from '../../components/ui/Button'
import { Input, Textarea, Select } from '../../components/ui/Input'

const TYPE_OPTIONS = [
  { value: '', label: 'Select type...' },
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

function RecipientPill({ name, type, onRemove }) {
  const getIcon = () => {
    switch (type) {
      case 'staff': return <User size={11} />
      case 'group': return <Users2 size={11} />
      case 'directorate': return <Building size={11} />
      case 'alert': return <Mail size={11} />
      default: return <Users size={11} />
    }
  }

  const getColor = () => {
    switch (type) {
      case 'staff': return 'rgba(52, 199, 89, 0.08)'
      case 'group': return 'rgba(255, 149, 0, 0.08)'
      case 'directorate': return 'rgba(0, 122, 255, 0.08)'
      case 'alert': return 'rgba(142, 142, 147, 0.08)'
      default: return 'rgba(0,122,255,0.08)'
    }
  }

  const getBorderColor = () => {
    switch (type) {
      case 'staff': return 'rgba(52, 199, 89, 0.18)'
      case 'group': return 'rgba(255, 149, 0, 0.18)'
      case 'directorate': return 'rgba(0, 122, 255, 0.18)'
      case 'alert': return 'rgba(142, 142, 147, 0.18)'
      default: return 'rgba(0,122,255,0.18)'
    }
  }

  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 10px 3px 8px', borderRadius: 20, fontSize: 12.5, fontWeight: 500,
      background: getColor(), color: 'var(--text-primary)',
      border: `1px solid ${getBorderColor()}`,
    }}>
      {getIcon()}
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

function RecipientSelector({ selectedRecipients, onToggleRecipient }) {
  const [activeTab, setActiveTab] = useState('directorate')
  const [query, setQuery] = useState('')

  // Fetch data for different recipient types
  const { data: directoratesData } = useQuery({
    queryKey: ['directorates-for-recipients'],
    queryFn: () => departmentService.list(),
    select: d => d?.results || d || [],
  })

  const { data: staffData } = useQuery({
    queryKey: ['staff-for-recipients'],
    queryFn: () => staffService.list(),
    select: d => d?.results || d || [],
  })

  const { data: groupsData } = useQuery({
    queryKey: ['staff-groups-for-recipients'],
    queryFn: () => staffGroupService.list(),
    select: d => d?.results || d || [],
  })

  const { data: alertRecipientsData } = useQuery({
    queryKey: ['alert-recipients-for-picker'],
    queryFn: () => alertRecipientService.list(),
    select: d => d?.results || d || [],
  })

  const directorates = (directoratesData || []).filter(d =>
    d.name.toLowerCase().includes(query.toLowerCase()) && d.is_active
  )

  const staff = (staffData || []).filter(s =>
    (s.full_name.toLowerCase().includes(query.toLowerCase()) ||
     s.email.toLowerCase().includes(query.toLowerCase())) && s.is_active
  )

  const groups = (groupsData || []).filter(g =>
    g.name.toLowerCase().includes(query.toLowerCase()) && g.is_active
  )

  const alertRecipients = (alertRecipientsData || []).filter(r =>
    r.name.toLowerCase().includes(query.toLowerCase()) && r.is_active
  )

  const getCurrentData = () => {
    switch (activeTab) {
      case 'directorate': return directorates
      case 'staff': return staff
      case 'group': return groups
      case 'alert': return alertRecipients
      default: return []
    }
  }

  const getSelectedIds = (type) => {
    return selectedRecipients.filter(r => r.type === type).map(r => r.id)
  }

  const handleToggle = (item, type) => {
    const recipient = {
      id: item.id,
      name: type === 'directorate' ? item.name : type === 'staff' ? item.full_name : item.name,
      type,
      data: item
    }
    onToggleRecipient(recipient)
  }

  const tabs = [
    { id: 'directorate', label: 'Directorates', icon: Building, count: directorates.length },
    { id: 'group', label: 'Groups', icon: Users2, count: groups.length },
    { id: 'staff', label: 'Staff', icon: User, count: staff.length },
    { id: 'alert', label: 'Others', icon: Mail, count: alertRecipients.length },
  ]

  return (
    <div style={{ border: '1px solid var(--border-default)', borderRadius: 10, overflow: 'hidden', background: 'var(--bg-surface)' }}>
      {/* Tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--border-subtle)' }}>
        {tabs.map(tab => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                flex: 1, padding: '12px 16px', border: 'none',
                background: isActive ? 'var(--bg-elevated)' : 'transparent',
                borderBottom: isActive ? '2px solid var(--accent-blue)' : '2px solid transparent',
                cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8,
                fontSize: 13, fontWeight: isActive ? 600 : 500,
                color: isActive ? 'var(--accent-blue)' : 'var(--text-secondary)',
              }}
            >
              <Icon size={14} />
              {tab.label}
              <span style={{
                background: isActive ? 'var(--accent-blue)' : 'var(--bg-tertiary)',
                color: isActive ? '#fff' : 'var(--text-tertiary)',
                padding: '2px 6px', borderRadius: 10, fontSize: 11, fontWeight: 600,
              }}>
                {tab.count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Search */}
      <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: 8 }}>
        <Search size={13} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
        <input value={query} onChange={e => setQuery(e.target.value)}
          placeholder={`Search ${activeTab}s...`}
          style={{ flex: 1, border: 'none', outline: 'none', fontSize: 13, background: 'transparent', color: 'var(--text-primary)' }} />
      </div>

      {/* List */}
      <div style={{ maxHeight: 280, overflowY: 'auto' }}>
        {getCurrentData().length === 0 ? (
          <p style={{ padding: '20px 16px', fontSize: 13, color: 'var(--text-tertiary)', margin: 0, textAlign: 'center' }}>
            {query ? `No ${activeTab}s match that search.` : `No ${activeTab}s found.`}
          </p>
        ) : getCurrentData().map(item => {
          const selected = getSelectedIds(activeTab).includes(item.id)
          const displayName = activeTab === 'directorate' ? item.name :
                             activeTab === 'staff' ? item.full_name : item.name
          const subtitle = activeTab === 'staff' ? item.email :
                          activeTab === 'directorate' ? item.code :
                          activeTab === 'group' ? `${item.member_count} members` : item.email

          return (
            <button key={item.id} type="button" onClick={() => handleToggle(item, activeTab)} style={{
              width: '100%', display: 'flex', alignItems: 'center', gap: 12,
              padding: '10px 14px', border: 'none',
              borderBottom: '1px solid var(--border-subtle)',
              background: selected ? 'rgba(0,122,255,0.05)' : 'transparent',
              cursor: 'pointer', textAlign: 'left',
            }}>
              <div style={{
                width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                background: selected ? 'var(--accent-blue)' : 'var(--bg-elevated)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 12, fontWeight: 700, color: selected ? '#fff' : 'var(--text-secondary)',
              }}>
                {displayName.substring(0, 2).toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{displayName}</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-tertiary)' }}>
                  {subtitle}
                </div>
              </div>
              {selected && (
                <div style={{ width: 18, height: 18, borderRadius: '50%', background: 'var(--accent-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Check size={11} style={{ color: '#fff' }} />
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

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: { priority: 'normal' }
  })

  const [selectedRecipients, setSelectedRecipients] = useState([])
  const [showRecipientPicker, setShowRecipientPicker] = useState(false)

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

  const toggleRecipient = (recipient) => setSelectedRecipients(prev =>
    prev.find(r => r.type === recipient.type && r.id === recipient.id)
      ? prev.filter(r => !(r.type === recipient.type && r.id === recipient.id))
      : [...prev, recipient]
  )

  const onSubmit = (values) => {
    const clean = Object.fromEntries(Object.entries(values).filter(([, v]) => v !== '' && v !== undefined))

    // Categorize recipients by type
    clean.recipient_staff = selectedRecipients.filter(r => r.type === 'staff').map(r => r.id)
    clean.recipient_groups = selectedRecipients.filter(r => r.type === 'group').map(r => r.id)
    clean.recipient_directorates = selectedRecipients.filter(r => r.type === 'directorate').map(r => r.id)
    clean.alert_recipients = selectedRecipients.filter(r => r.type === 'alert').map(r => r.id)

    mutation.mutate(clean)
  }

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

      <form onSubmit={handleSubmit(onSubmit)} className="lux-card p-6 space-y-6">
        {/* Basic Information */}
        <div className="space-y-5">
          <h2 className="text-[16px] font-[600]" style={{ color: 'var(--text-primary)' }}>
            Basic Information
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                Subject *
              </label>
              <Input
                {...register('subject', { required: 'Subject is required' })}
                placeholder="Brief description of the correspondence"
                error={errors.subject?.message}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                Type *
              </label>
              <Select
                {...register('correspondence_type', { required: 'Type is required' })}
                options={TYPE_OPTIONS}
                error={errors.correspondence_type?.message}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                Priority
              </label>
              <Select
                {...register('priority')}
                options={PRIORITY_OPTIONS}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                Directorate
              </label>
              <Select
                {...register('directorate')}
                options={[
                  { value: '', label: 'Select directorate...' },
                  ...departments.flatMap(d => d.directorates?.map(dir => ({
                    value: dir.id,
                    label: `${dir.name} (${d.name})`
                  })) || [])
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                Sender
              </label>
              <Input
                {...register('sender')}
                placeholder="Who sent this correspondence"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                Reference Number
              </label>
              <Input
                {...register('reference_number')}
                placeholder="Official reference or tracking number"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                Date Received *
              </label>
              <Input
                type="date"
                {...register('date_received', { required: 'Date received is required' })}
                error={errors.date_received?.message}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                Due Date
              </label>
              <Input
                type="date"
                {...register('due_date')}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                Meeting Date & Time
              </label>
              <Input
                type="datetime-local"
                {...register('meeting_date')}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                Venue
              </label>
              <Input
                {...register('venue')}
                placeholder="Meeting location"
              />
            </div>
          </div>
        </div>

        {/* Recipients */}
        <div className="space-y-4">
          <h2 className="text-[16px] font-[600]" style={{ color: 'var(--text-primary)' }}>
            Recipients
          </h2>
          <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
            Select directorates, groups, individual staff, or other recipients to notify via email
          </p>

          {selectedRecipients.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {selectedRecipients.map(recipient => (
                <RecipientPill
                  key={`${recipient.type}-${recipient.id}`}
                  name={recipient.name}
                  type={recipient.type}
                  onRemove={() => toggleRecipient(recipient)}
                />
              ))}
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => setShowRecipientPicker(!showRecipientPicker)}
            className="w-full"
          >
            <Users size={14} className="mr-2" />
            {showRecipientPicker ? 'Hide' : 'Select'} Recipients ({selectedRecipients.length} selected)
          </Button>

          {showRecipientPicker && (
            <RecipientSelector
              selectedRecipients={selectedRecipients}
              onToggleRecipient={toggleRecipient}
            />
          )}
        </div>

        {/* Additional Details */}
        <div className="space-y-4">
          <h2 className="text-[16px] font-[600]" style={{ color: 'var(--text-primary)' }}>
            Additional Details
          </h2>

          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
              Action Required
            </label>
            <Textarea
              {...register('action_required')}
              placeholder="What action needs to be taken?"
              rows={3}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
              Remarks
            </label>
            <Textarea
              {...register('remarks')}
              placeholder="Additional notes or comments"
              rows={3}
            />
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-3 pt-4 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate(-1)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? 'Creating...' : 'Create Correspondence'}
          </Button>
        </div>
      </form>
    </div>
  )
}
