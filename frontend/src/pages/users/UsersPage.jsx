import { useState, useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Users, Plus, Edit, UserX, Shield } from 'lucide-react'
import { userService, departmentService } from '../../services'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/ui/Toast'
import Button from '../../components/ui/Button'
import { Modal, ConfirmModal } from '../../components/ui/Modal'
import { Input, Select } from '../../components/ui/Input'
import { Avatar } from '../../components/ui/Avatar'
import Badge from '../../components/ui/Badge'
import Spinner from '../../components/ui/Spinner'

const ROLES = [
  { value: 'admin', label: 'Administrator' },
  { value: 'directorate_secretary', label: 'Directorate Secretary' },
]

function UserModal({ open, onClose, initial, departments }) {
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const isEdit = !!initial

  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: isEdit ? {
      full_name: initial.full_name,
      email: initial.email,
      staff_id: initial.staff_id,
      role: initial.role,
      staff_grade: initial.staff_grade || '',
      directorate: initial.directorate || '',
      phone: initial.phone || '',
    } : { role: 'directorate_secretary', staff_grade: '' },
  })

  // Reset form when initial data changes
  useEffect(() => {
    if (initial) {
      reset({
        full_name: initial.full_name,
        email: initial.email,
        staff_id: initial.staff_id,
        role: initial.role,
        staff_grade: initial.staff_grade || '',
        directorate: initial.directorate || '',
        phone: initial.phone || '',
      })
    } else {
      reset({ role: 'directorate_secretary', staff_grade: '' })
    }
  }, [initial, reset])

  const mutation = useMutation({
    mutationFn: async (data) => {
      if (isEdit && initial?.id) {
        return userService.update(initial.id, data)
      } else {
        return userService.create(data)
      }
    },
    onSuccess: () => {
      onClose()
      queryClient.invalidateQueries({ queryKey: ['users'] })
      addToast({ type: 'success', title: isEdit ? 'User updated' : 'User created' })
    },
    onError: (err) => {
      const data = err?.response?.data
      const msg = data?.email?.[0] || data?.password?.[0] || JSON.stringify(data) || 'Could not save user.'
      addToast({ type: 'error', title: 'Error', message: msg })
    },
  })

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={isEdit ? 'Edit User' : 'New User'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={mutation.isPending}
            onClick={handleSubmit(d => mutation.mutate(d))}>
            {isEdit ? 'Save Changes' : 'Create User'}
          </Button>
        </>
      }
    >
      <div className="space-y-4 py-2">
        <Input
          label="Full Name *"
          {...register('full_name', { required: 'Name is required' })}
          error={errors.full_name?.message}
        />
        <Input
          label="Email *"
          type="email"
          {...register('email', { required: 'Email is required' })}
          error={errors.email?.message}
        />
        {!isEdit && (
          <Input
            label="Password *"
            type="password"
            {...register('password', { required: 'Password is required', minLength: { value: 8, message: 'Min 8 characters' } })}
            error={errors.password?.message}
          />
        )}
        <div className="grid grid-cols-2 gap-4">
          <Input label="Staff ID" {...register('staff_id')} />
          <Input label="Phone" {...register('phone')} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Role *"
            defaultValue={isEdit ? initial.role : 'staff'}
            {...register('role', { required: true })}
            options={ROLES}
            error={errors.role ? 'Role is required' : undefined}
          />
          <Select
            label="Staff Grade"
            defaultValue={isEdit ? (initial.staff_grade || '') : ''}
            {...register('staff_grade')}
            options={[
              { value: '', label: 'Not set' },
              { value: 'general', label: 'General Staff' },
              { value: 'senior', label: 'Senior Staff' },
              { value: 'junior', label: 'Junior Staff' },
            ]}
          />
        </div>
        <Select
          label="Directorate"
          defaultValue={isEdit ? (initial.directorate ? String(initial.directorate) : '') : ''}
          {...register('directorate')}
          options={[
            { value: '', label: 'No directorate' },
            ...departments.map(d => ({ value: String(d.id), label: d.name })),
          ]}
        />
      </div>
    </Modal>
  )
}

const ROLE_LABELS = {
  admin: 'Admin',
  registry_officer: 'Registry',
  directorate_secretary: 'Secretary',
  directorate_head: 'Dir. Head',
  staff: 'Staff',
  management: 'Management',
}

export default function UsersPage() {
  const { isAdmin } = useAuth()
  const [modal, setModal] = useState(null)
  const [confirmDeactivate, setConfirmDeactivate] = useState(null)
  const [search, setSearch] = useState('')
  const { addToast } = useToast()
  const queryClient = useQueryClient()

  const { data: usersData, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => userService.list({ page_size: 200 }),
    select: d => d?.results || d || [],
  })
  const users = (usersData || []).filter(u =>
    !search || u.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  )

  const { data: departments = [] } = useQuery({
    queryKey: ['departments'],
    queryFn: () => departmentService.list({ page_size: 200 }),
    select: d => d?.results || d || [],
  })

  const deactivateMutation = useMutation({
    mutationFn: (id) => userService.deactivate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      addToast({ type: 'success', title: 'User deactivated' })
      setConfirmDeactivate(null)
    },
  })

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-[600] tracking-[-0.02em]" style={{ color: 'var(--text-primary)' }}>
            Users
          </h1>
          <p className="text-[13px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {users.length} user{users.length !== 1 ? 's' : ''}
          </p>
        </div>
        {isAdmin && (
          <Button variant="primary" size="sm" onClick={() => setModal('new')}>
            <Plus size={13} /> New User
          </Button>
        )}
      </div>

      {/* Search */}
      <input
        type="text"
        placeholder="Search by name or email…"
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="lux-input max-w-xs h-9 text-[13.5px]"
      />

      {/* Table */}
      <div className="lux-card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16"><Spinner size="lg" /></div>
        ) : !users.length ? (
          <div className="flex flex-col items-center py-16 text-center">
            <Users size={32} className="mb-3" style={{ color: 'var(--text-tertiary)' }} />
            <p className="text-[14px] font-[500]" style={{ color: 'var(--text-primary)' }}>No users found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="lux-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Staff ID</th>
                  <th>Role</th>
                  <th>Directorate</th>
                  <th>Status</th>
                  {isAdmin && <th></th>}
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id} className={isAdmin ? 'cursor-pointer group' : ''}
                    onClick={() => isAdmin && setModal(u)}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <Avatar name={u.full_name} src={u.avatar} size="sm" />
                        <div>
                          <p className="text-[13px] font-[500] group-hover:underline" style={{ color: isAdmin ? 'var(--accent-blue)' : 'var(--text-primary)' }}>
                            {u.full_name}
                          </p>
                          <p className="text-[12px]" onClick={e => e.stopPropagation()}>
                            <a href={`mailto:${u.email}`} className="no-underline hover:underline"
                              style={{ color: 'var(--accent-blue)' }}>
                              {u.email}
                            </a>
                          </p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="font-mono text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                        {u.staff_id || '—'}
                      </span>
                    </td>
                    <td>
                      <span className="flex items-center gap-1.5 text-[12.5px]"
                        style={{ color: 'var(--text-secondary)' }}>
                        {u.role === 'admin' && <Shield size={11} style={{ color: 'var(--accent-blue)' }} />}
                        {ROLE_LABELS[u.role] || u.role}
                      </span>
                    </td>
                    <td>
                      <span className="text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
                        {u.directorate_name || '—'}
                      </span>
                    </td>
                    <td>
                      <span className={[
                        'text-[11.5px] font-[600] px-2 py-0.5 rounded-lg',
                        u.is_active ? 'text-[var(--accent-green)]' : 'text-[var(--text-tertiary)]'
                      ].join(' ')}
                        style={{
                          background: u.is_active ? 'var(--bg-tinted-green)' : 'var(--border-subtle)'
                        }}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    {isAdmin && (
                      <td>
                        <div className="flex items-center gap-1.5 justify-end">
                          <Button variant="ghost" size="sm" onClick={() => setModal(u)}>
                            <Edit size={11} />
                          </Button>
                          {u.is_active && (
                            <Button variant="ghost" size="sm" onClick={() => setConfirmDeactivate(u)}
                              style={{ color: 'var(--accent-red)' }}>
                              <UserX size={11} />
                            </Button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      {modal && (
        <UserModal
          open={!!modal}
          onClose={() => setModal(null)}
          initial={modal === 'new' ? null : modal}
          departments={departments}
        />
      )}

      <ConfirmModal
        isOpen={!!confirmDeactivate}
        onClose={() => setConfirmDeactivate(null)}
        onConfirm={() => deactivateMutation.mutate(confirmDeactivate.id)}
        title="Deactivate User"
        message={`Deactivate ${confirmDeactivate?.full_name}? They will lose access immediately.`}
        confirmText="Deactivate"
        danger
        loading={deactivateMutation.isPending}
      />
    </div>
  )
}
