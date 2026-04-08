import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Building2, Plus, Edit, Users } from 'lucide-react'
import { departmentService } from '../../services'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/ui/Toast'
import Button from '../../components/ui/Button'
import { Modal, ConfirmModal } from '../../components/ui/Modal'
import { Input, Textarea } from '../../components/ui/Input'
import Spinner from '../../components/ui/Spinner'

function DepartmentModal({ open, onClose, initial }) {
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const isEdit = !!initial

  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: initial || {},
  })

  // Reset form when initial data changes
  useEffect(() => {
    if (initial) {
      reset(initial)
    } else {
      reset({})
    }
  }, [initial, reset])

  const mutation = useMutation({
    mutationFn: async (data) => {
      if (isEdit && initial?.id) {
        return departmentService.update(initial.id, data)
      } else {
        return departmentService.create(data)
      }
    },
    onSuccess: () => {
      onClose()
      queryClient.invalidateQueries({ queryKey: ['departments'] })
      addToast({ type: 'success', title: isEdit ? 'Department updated' : 'Department created' })
    },
    onError: (err) => {
      const msg = err?.response?.data ? JSON.stringify(err.response.data) : 'Could not save department.'
      addToast({ type: 'error', title: 'Error', message: msg })
    },
  })

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={isEdit ? 'Edit Department' : 'New Department'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={mutation.isPending} onClick={handleSubmit(d => mutation.mutate(d))}>
            {isEdit ? 'Save Changes' : 'Create'}
          </Button>
        </>
      }
    >
      <div className="space-y-4 py-2">
        <Input
          label="Name *"
          {...register('name', { required: 'Name is required' })}
          error={errors.name?.message}
        />
        <Input
          label="Code *"
          {...register('code', { required: 'Code is required' })}
          error={errors.code?.message}
          placeholder="e.g. FINANCE, HR"
        />
        <Input
          label="Group Email"
          type="email"
          {...register('email', {
            pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' },
          })}
          error={errors.email?.message}
          placeholder="directorate@organisation.com"
        />
        <Textarea
          label="Description"
          {...register('description')}
          rows={2}
        />
      </div>
    </Modal>
  )
}

export default function DepartmentsPage() {
  const { isAdmin } = useAuth()
  const navigate = useNavigate()
  const [modal, setModal] = useState(null) // null | 'new' | dept obj
  const [confirmDeactivate, setConfirmDeactivate] = useState(null)
  const { addToast } = useToast()
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['departments'],
    queryFn: () => departmentService.list({ page_size: 200 }),
    select: d => d?.results || d || [],
  })
  const departments = data || []

  const deactivateMutation = useMutation({
    mutationFn: (id) => departmentService.update(id, { is_active: false }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] })
      addToast({ type: 'success', title: 'Department deactivated' })
      setConfirmDeactivate(null)
    },
  })

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-[600] tracking-[-0.02em]" style={{ color: 'var(--text-primary)' }}>
            Departments
          </h1>
          <p className="text-[13px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {departments.length} department{departments.length !== 1 ? 's' : ''}
          </p>
        </div>
        {isAdmin && (
          <Button variant="primary" size="sm" onClick={() => setModal('new')}>
            <Plus size={13} /> New Department
          </Button>
        )}
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : !departments.length ? (
        <div className="lux-card flex flex-col items-center py-16 text-center">
          <Building2 size={32} className="mb-3" style={{ color: 'var(--text-tertiary)' }} />
          <p className="text-[15px] font-[500]" style={{ color: 'var(--text-primary)' }}>
            No departments yet
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {departments.map(dept => (
            <div key={dept.id} className="lux-card p-5 space-y-3 cursor-pointer transition-shadow hover:shadow-lux-md"
              onClick={() => navigate(`/correspondence?directorate=${dept.id}`)}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-[12px] flex items-center justify-center"
                    style={{ background: 'var(--bg-tinted-blue)' }}>
                    <Building2 size={16} style={{ color: 'var(--accent-blue)' }} />
                  </div>
                  <div>
                    <p className="text-[14px] font-[600] hover:underline" style={{ color: 'var(--accent-blue)' }}>
                      {dept.name}
                    </p>
                    <p className="text-[11.5px] font-[700] font-mono tracking-wide"
                      style={{ color: 'var(--text-tertiary)' }}>
                      {dept.code}
                    </p>
                  </div>
                </div>
                {!dept.is_active && (
                  <span className="text-[12px] font-[600] uppercase tracking-wider px-2 py-0.5 rounded-lg"
                    style={{ background: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>
                    Inactive
                  </span>
                )}
              </div>

              {dept.description && (
                <p className="text-[12.5px] leading-relaxed line-clamp-2"
                  style={{ color: 'var(--text-secondary)' }}>
                  {dept.description}
                </p>
              )}

              <div className="flex items-center gap-3 text-[12px]" style={{ color: 'var(--text-tertiary)' }}>
                <span className="flex items-center gap-1">
                  <Users size={11} />
                  {dept.member_count ?? 0} member{dept.member_count !== 1 ? 's' : ''}
                </span>
                {dept.head_name && (
                  <>
                    <span>·</span>
                    <span>Head: {dept.head_name}</span>
                  </>
                )}
              </div>
              {dept.email && (
                <p className="text-[11.5px] truncate" onClick={e => e.stopPropagation()}>
                  <a href={`mailto:${dept.email}`} className="no-underline hover:underline"
                    style={{ color: 'var(--accent-blue)' }}>
                    {dept.email}
                  </a>
                </p>
              )}

              {isAdmin && (
                <div className="flex items-center gap-2 pt-1 border-t" style={{ borderColor: 'var(--border-subtle)' }}
                  onClick={e => e.stopPropagation()}>
                  <Button variant="ghost" size="sm" onClick={() => setModal(dept)}>
                    <Edit size={11} /> Edit
                  </Button>
                  {dept.is_active && (
                    <Button variant="ghost" size="sm" style={{ color: 'var(--accent-red)' }}
                      onClick={() => setConfirmDeactivate(dept)}>
                      Deactivate
                    </Button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modals */}
      {modal && (
        <DepartmentModal
          open={!!modal}
          onClose={() => setModal(null)}
          initial={modal === 'new' ? null : modal}
        />
      )}

      <ConfirmModal
        isOpen={!!confirmDeactivate}
        onClose={() => setConfirmDeactivate(null)}
        onConfirm={() => deactivateMutation.mutate(confirmDeactivate.id)}
        title="Deactivate Department"
        message={`Deactivate "${confirmDeactivate?.name}"? Members will still be visible but the department won't be available for new assignments.`}
        confirmText="Deactivate"
        danger
        loading={deactivateMutation.isPending}
      />
    </div>
  )
}
