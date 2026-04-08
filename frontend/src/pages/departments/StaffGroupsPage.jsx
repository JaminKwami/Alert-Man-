import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Users2, Plus, Edit, Trash2, Search, Building, User } from 'lucide-react'
import { staffGroupService, staffService, departmentService } from '../../services'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/ui/Toast'
import Button from '../../components/ui/Button'
import { Modal, ConfirmModal } from '../../components/ui/Modal'
import { Input, Textarea } from '../../components/ui/Input'
import Spinner from '../../components/ui/Spinner'

function StaffGroupModal({ open, onClose, initial, directorates, staff }) {
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const isEdit = !!initial

  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: initial || { members: [] },
  })

  const [selectedMembers, setSelectedMembers] = useState(initial?.members || [])

  // Reset form and selected members when initial data changes
  useEffect(() => {
    if (initial) {
      reset(initial)
      setSelectedMembers(initial.members || [])
    } else {
      reset({ members: [] })
      setSelectedMembers([])
    }
  }, [initial, reset])

  const directorateOptions = directorates.map(d => ({
    value: d.id,
    label: `${d.name} (${d.division_name || 'No Division'})`
  }))

  const availableStaff = staff.filter(s =>
    !selectedMembers.find(m => m.id === s.id)
  )

  const toggleMember = (member) => {
    setSelectedMembers(prev =>
      prev.find(m => m.id === member.id)
        ? prev.filter(m => m.id !== member.id)
        : [...prev, member]
    )
  }

  const mutation = useMutation({
    mutationFn: async (data) => {
      const payload = {
        ...data,
        members: selectedMembers.map(m => m.id)
      }
      if (isEdit && initial?.id) {
        return staffGroupService.update(initial.id, payload)
      } else {
        return staffGroupService.create(payload)
      }
    },
    onSuccess: () => {
      onClose()
      queryClient.invalidateQueries({ queryKey: ['staff-groups'] })
      addToast({ type: 'success', title: isEdit ? 'Group updated' : 'Group created' })
    },
    onError: (err) => {
      const msg = err?.response?.data ? JSON.stringify(err.response.data) : 'Could not save group.'
      addToast({ type: 'error', title: 'Error', message: msg })
    },
  })

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={isEdit ? 'Edit Staff Group' : 'Create Staff Group'}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={mutation.isPending} onClick={handleSubmit(d => mutation.mutate(d))}>
            {isEdit ? 'Save Changes' : 'Create Group'}
          </Button>
        </>
      }
    >
      <form className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
              Group Name *
            </label>
            <Input
              {...register('name', { required: 'Group name is required' })}
              placeholder="Enter group name"
              error={errors.name?.message}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
              Directorate *
            </label>
            <select
              {...register('directorate', { required: 'Directorate is required' })}
              className="lux-input"
              style={{ width: '100%' }}
            >
              <option value="">Select directorate...</option>
              {directorateOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {errors.directorate && (
              <p className="text-sm text-red-500 mt-1">{errors.directorate.message}</p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
            Description
          </label>
          <Textarea
            {...register('description')}
            placeholder="Describe the purpose of this group"
            rows={3}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
            Group Members ({selectedMembers.length} selected)
          </label>

          {selectedMembers.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {selectedMembers.map(member => (
                <span key={member.id} className="inline-flex items-center gap-2 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                  <User size={12} />
                  {member.full_name}
                  <button
                    type="button"
                    onClick={() => toggleMember(member)}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="border rounded-lg p-3 max-h-48 overflow-y-auto">
            <div className="space-y-2">
              {availableStaff.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">
                  {staff.length === 0 ? 'No staff members available' : 'All staff members are already in this group'}
                </p>
              ) : (
                availableStaff.map(member => (
                  <div key={member.id} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded">
                    <input
                      type="checkbox"
                      checked={selectedMembers.some(m => m.id === member.id)}
                      onChange={() => toggleMember(member)}
                      className="rounded"
                    />
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center text-xs font-medium">
                        {member.full_name.split(' ').map(n => n[0]).join('').toUpperCase()}
                      </div>
                      <div>
                        <div className="text-sm font-medium">{member.full_name}</div>
                        <div className="text-xs text-gray-500">{member.position || 'No position'}</div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </form>
    </Modal>
  )
}

export default function StaffGroupsPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { addToast } = useToast()
  const queryClient = useQueryClient()

  const [search, setSearch] = useState('')
  const [selectedDirectorate, setSelectedDirectorate] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingGroup, setEditingGroup] = useState(null)
  const [deletingGroup, setDeletingGroup] = useState(null)

  const { data: groupsData, isLoading } = useQuery({
    queryKey: ['staff-groups', { search, directorate: selectedDirectorate }],
    queryFn: () => staffGroupService.list({
      search,
      directorate: selectedDirectorate || undefined
    }),
    select: d => d?.results || d || [],
  })

  const { data: directoratesData } = useQuery({
    queryKey: ['directorates'],
    queryFn: () => departmentService.list(),
    select: d => d?.results || d || [],
  })

  const { data: staffData } = useQuery({
    queryKey: ['staff'],
    queryFn: () => staffService.list(),
    select: d => d?.results || d || [],
  })

  const directorates = directoratesData || []
  const staff = staffData || []

  const deleteMutation = useMutation({
    mutationFn: (id) => staffGroupService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-groups'] })
      addToast({ type: 'success', title: 'Group deleted' })
      setDeletingGroup(null)
    },
    onError: () => {
      addToast({ type: 'error', title: 'Could not delete group' })
    },
  })

  const filteredGroups = groupsData || []

  const canManageGroups = user?.role === 'admin' || user?.role === 'directorate_secretary'

  if (!canManageGroups) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Users2 size={48} className="mx-auto text-gray-400 mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">Only administrators and directorate secretaries can manage staff groups.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Staff Groups
          </h1>
          <p className="text-gray-600">Create and manage groups for targeted notifications</p>
        </div>

        <Button onClick={() => setShowModal(true)}>
          <Plus size={16} className="mr-2" />
          Create Group
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search groups..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="lux-input pl-10 w-full"
            />
          </div>
        </div>

        <select
          value={selectedDirectorate}
          onChange={(e) => setSelectedDirectorate(e.target.value)}
          className="lux-input min-w-48"
        >
          <option value="">All Directorates</option>
          {directorates.map(d => (
            <option key={d.id} value={d.id}>
              {d.name} ({d.division_name || 'No Division'})
            </option>
          ))}
        </select>
      </div>

      {/* Groups List */}
      <div className="lux-card">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : filteredGroups.length === 0 ? (
          <div className="text-center py-8">
            <Users2 size={48} className="mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No staff groups found</h3>
            <p className="text-gray-600 mb-4">
              {search || selectedDirectorate ? 'Try adjusting your filters.' : 'Get started by creating your first staff group.'}
            </p>
            {!search && !selectedDirectorate && (
              <Button onClick={() => setShowModal(true)}>
                <Plus size={16} className="mr-2" />
                Create Group
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredGroups.map((group) => (
              <div key={group.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                      <Users2 size={20} className="text-orange-600" />
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900">{group.name}</h3>
                      <p className="text-sm text-gray-500">{group.directorate_name}</p>
                    </div>
                  </div>

                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditingGroup(group)
                        setShowModal(true)
                      }}
                    >
                      <Edit size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeletingGroup(group)}
                      className="text-red-600 hover:text-red-900"
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>

                {group.description && (
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                    {group.description}
                  </p>
                )}

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-sm text-gray-500">
                    <User size={14} />
                    {group.member_count} members
                  </div>

                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                    group.is_active
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {group.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                {group.members && group.members.length > 0 && (
                  <div className="mt-3 pt-3 border-t">
                    <p className="text-xs text-gray-500 mb-2">Members:</p>
                    <div className="flex flex-wrap gap-1">
                      {group.members.slice(0, 3).map(member => (
                        <span key={member.id} className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                          {member.full_name}
                        </span>
                      ))}
                      {group.members.length > 3 && (
                        <span className="text-xs text-gray-500">
                          +{group.members.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      <StaffGroupModal
        open={showModal}
        onClose={() => {
          setShowModal(false)
          setEditingGroup(null)
        }}
        initial={editingGroup}
        directorates={directorates}
        staff={staff}
      />

      <ConfirmModal
        isOpen={!!deletingGroup}
        onClose={() => setDeletingGroup(null)}
        onConfirm={() => deleteMutation.mutate(deletingGroup.id)}
        title="Delete Staff Group"
        message={`Are you sure you want to delete "${deletingGroup?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        confirmVariant="danger"
        loading={deleteMutation.isPending}
      />
    </div>
  )
}