import { useNavigate, useParams } from 'react-router-dom'
import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { ArrowLeft } from 'lucide-react'
import { correspondenceService, departmentService } from '../../services'
import { useToast } from '../../components/ui/Toast'
import Button from '../../components/ui/Button'
import { Input, Textarea, Select } from '../../components/ui/Input'
import Spinner from '../../components/ui/Spinner'

const TYPE_OPTIONS = [
  { value: 'letter', label: 'Letter' },
  { value: 'memo', label: 'Memo' },
  { value: 'meeting_notice', label: 'Meeting Notice' },
  { value: 'request', label: 'Request' },
  { value: 'invitation', label: 'Invitation' },
  { value: 'internal', label: 'Internal' },
  { value: 'other', label: 'Other' },
]

const PRIORITY_OPTIONS = [
  { value: 'normal', label: 'Normal' },
  { value: 'low', label: 'Low' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
]

function fmtDate(v) {
  if (!v) return ''
  return v.includes('T') ? v.slice(0, 16) : v
}

export default function EditCorrespondence() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { addToast } = useToast()
  const queryClient = useQueryClient()

  const { data: corr, isLoading } = useQuery({
    queryKey: ['correspondence', id],
    queryFn: () => correspondenceService.get(id),
  })

  const { data: departmentsData } = useQuery({
    queryKey: ['departments'],
    queryFn: () => departmentService.list(),
    select: d => d?.results || d || [],
  })
  const departments = departmentsData || []

  const { register, handleSubmit, reset, formState: { errors } } = useForm()

  useEffect(() => {
    if (corr) {
      reset({
        subject: corr.subject || '',
        sender: corr.sender || '',
        reference_number: corr.reference_number || '',
        correspondence_type: corr.correspondence_type || '',
        priority: corr.priority || 'normal',
        date_received: corr.date_received || '',
        due_date: corr.due_date || '',
        meeting_date: fmtDate(corr.meeting_date),
        venue: corr.venue || '',
        directorate: corr.directorate || '',
        action_required: corr.action_required || '',
        remarks: corr.remarks || '',
      })
    }
  }, [corr, reset])

  const mutation = useMutation({
    mutationFn: (data) => correspondenceService.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['correspondence', id] })
      queryClient.invalidateQueries({ queryKey: ['correspondence'] })
      addToast({ type: 'success', title: 'Saved' })
      navigate(`/correspondence/${id}`)
    },
    onError: (err) => {
      const msg = err?.response?.data ? JSON.stringify(err.response.data) : 'Please check the form and try again.'
      addToast({ type: 'error', title: 'Save failed', message: msg })
    },
  })

  const onSubmit = (values) => {
    const clean = Object.fromEntries(
      Object.entries(values).filter(([, v]) => v !== '' && v !== undefined)
    )
    mutation.mutate(clean)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Spinner size="lg" />
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="lux-btn lux-btn-ghost lux-btn-sm px-2">
          <ArrowLeft size={15} />
        </button>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[20px] font-[600] tracking-[-0.02em]" style={{ color: 'var(--text-primary)' }}>
              Edit Correspondence
            </h1>
            {corr && (
              <span className="text-[12.5px] font-[700] font-mono px-2 py-0.5 rounded-lg"
                style={{ background: 'var(--bg-tinted-blue)', color: 'var(--accent-blue)' }}>
                {corr.correspondence_id}
              </span>
            )}
          </div>
          <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
            Update correspondence details
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="lux-card p-6 space-y-5">
        {/* Subject */}
        <Input
          label="Subject *"
          {...register('subject', { required: 'Subject is required' })}
          error={errors.subject?.message}
        />

        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Type *"
            {...register('correspondence_type', { required: 'Type is required' })}
            error={errors.correspondence_type?.message}
            options={TYPE_OPTIONS}
          />
          <Select
            label="Priority *"
            {...register('priority', { required: true })}
            options={PRIORITY_OPTIONS}
          />
        </div>

        <Input
          label="Sender / From *"
          {...register('sender', { required: 'Sender is required' })}
          error={errors.sender?.message}
        />

        <div className="grid grid-cols-2 gap-4">
          <Input label="Reference Number" {...register('reference_number')} />
          <Select
            label="Directorate"
            {...register('directorate')}
          >
            <option value="">No directorate</option>
            {departments.map(d => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            type="date"
            label="Date Received *"
            {...register('date_received', { required: 'Date received is required' })}
            error={errors.date_received?.message}
          />
          <Input type="date" label="Due Date" {...register('due_date')} />
        </div>

        <Input
          type="datetime-local"
          label="Meeting Date / Time"
          {...register('meeting_date')}
        />

        <Input
          label="Venue"
          {...register('venue')}
          placeholder="e.g. Conference Room A, Head Office"
          hint="Location for meetings or events"
        />

        <Textarea label="Action Required" {...register('action_required')} rows={3} />
        <Textarea label="Remarks" {...register('remarks')} rows={2} />

        <div className="flex items-center justify-end gap-3 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <Button variant="ghost" type="button" onClick={() => navigate(-1)}>Cancel</Button>
          <Button variant="primary" type="submit" loading={mutation.isPending}>Save Changes</Button>
        </div>
      </form>
    </div>
  )
}
