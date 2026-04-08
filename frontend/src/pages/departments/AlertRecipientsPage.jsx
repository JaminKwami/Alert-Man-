import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Users, Plus, Edit, Trash2, Search, Mail, Building, User, ExternalLink } from 'lucide-react'
import { alertRecipientService, departmentService } from '../../services'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/ui/Toast'
import Button from '../../components/ui/Button'
import { Modal, ConfirmModal } from '../../components/ui/Modal'
import { Input, Textarea } from '../../components/ui/Input'
import Spinner from '../../components/ui/Spinner'

function AlertRecipientModal({ open, onClose, initial, directorates }) {
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const isEdit = !!initial

  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: initial || { recipient_type: 'external' },
  })

  // Reset form when initial data changes
  useEffect(() => {
    if (initial) {
      reset(initial)
    } else {
      reset({ recipient_type: 'external' })
    }
  }, [initial, reset])

  const mutation = useMutation({
    mutationFn: async (data) => {
      if (isEdit && initial?.id) {
        return alertRecipientService.update(initial.id, data)
      } else {
        return alertRecipientService.create(data)
      }
    },
    onSuccess: () => {
      onClose()
      queryClient.invalidateQueries({ queryKey: ['alert-recipients'] })
      addToast({ type: 'success', title: isEdit ? 'Recipient updated' : 'Recipient added' })
    },
    onError: (err) => {
      const msg = err?.response?.data ? JSON.stringify(err.response.data) : 'Could not save recipient.'
      addToast({ type: 'error', title: 'Error', message: msg })
    },
  })

  const directorateOptions = directorates.map(d => ({
    value: d.id,
    label: `${d.name} (${d.division_name || 'No Division'})`
  }))

  const recipientTypeOptions = [
    { value: 'individual', label: 'Individual' },
    { value: 'directorate', label: 'Directorate / Group' },
    { value: 'external', label: 'External Party / Client' },
  ]

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={isEdit ? 'Edit Alert Recipient' : 'Add Alert Recipient'}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={mutation.isPending} onClick={handleSubmit(d => mutation.mutate(d))}>
            {isEdit ? 'Save Changes' : 'Add Recipient'}
          </Button>
        </>
      }
    >
      <form className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
              Display Name *
            </label>
            <Input
              {...register('name', { required: 'Display name is required' })}
              placeholder="e.g. John Smith, ACME Corp"
              error={errors.name?.message}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
              Email Address *
            </label>
            <Input
              type="email"
              {...register('email', { required: 'Email is required' })}
              placeholder="recipient@example.com"
              error={errors.email?.message}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
              Title/Position
            </label>
            <Input
              {...register('title')}
              placeholder="CEO, Manager, etc."
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
              Recipient Type *
            </label>
            <select
              {...register('recipient_type', { required: 'Recipient type is required' })}
              className="lux-input"
              style={{ width: '100%' }}
            >
              {recipientTypeOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {errors.recipient_type && (
              <p className="text-sm text-red-500 mt-1">{errors.recipient_type.message}</p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
            Linked Directorate (Optional)
          </label>
          <select
            {...register('linked_directorate')}
            className="lux-input"
            style={{ width: '100%' }}
          >
            <option value="">No linked directorate</option>
            {directorateOptions.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
            Description
          </label>
          <Textarea
            {...register('description')}
            placeholder="Additional notes about this recipient"
            rows={3}
          />
        </div>
      </form>
    </Modal>
  )
}

export default function AlertRecipientsPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { addToast } = useToast()
  const queryClient = useQueryClient()

  const [search, setSearch] = useState('')
  const [selectedType, setSelectedType] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingRecipient, setEditingRecipient] = useState(null)
  const [deletingRecipient, setDeletingRecipient] = useState(null)

  const { data: recipientsData, isLoading } = useQuery({
    queryKey: ['alert-recipients', { search, recipient_type: selectedType }],
    queryFn: () => alertRecipientService.list({
      search,
      recipient_type: selectedType || undefined
    }),
    select: d => d?.results || d || [],
  })

  const { data: directoratesData } = useQuery({
    queryKey: ['directorates'],
    queryFn: () => departmentService.list(),
    select: d => d?.results || d || [],
  })

  const directorates = directoratesData || []

  const deleteMutation = useMutation({
    mutationFn: (id) => alertRecipientService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alert-recipients'] })
      addToast({ type: 'success', title: 'Recipient deleted' })
      setDeletingRecipient(null)
    },
    onError: () => {
      addToast({ type: 'error', title: 'Could not delete recipient' })
    },
  })

  const filteredRecipients = recipientsData || []

  const canManageRecipients = user?.role === 'admin'

  if (!canManageRecipients) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Users size={48} className="mx-auto text-gray-400 mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">Only administrators can manage alert recipients.</p>
        </div>
      </div>
    )
  }

  const getTypeIcon = (type) => {
    switch (type) {
      case 'individual': return <User size={16} />
      case 'directorate': return <Building size={16} />
      case 'external': return <ExternalLink size={16} />
      default: return <Mail size={16} />
    }
  }

  const getTypeColor = (type) => {
    switch (type) {
      case 'individual': return 'bg-blue-100 text-blue-800'
      case 'directorate': return 'bg-green-100 text-green-800'
      case 'external': return 'bg-purple-100 text-purple-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Alert Recipients
          </h1>
          <p className="text-gray-600">Manage email recipients for correspondence notifications</p>
        </div>

        <Button onClick={() => setShowModal(true)}>
          <Plus size={16} className="mr-2" />
          Add Recipient
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search recipients..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="lux-input pl-10 w-full"
            />
          </div>
        </div>

        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          className="lux-input min-w-48"
        >
          <option value="">All Types</option>
          <option value="individual">Individuals</option>
          <option value="directorate">Directorates/Groups</option>
          <option value="external">External Parties</option>
        </select>
      </div>

      {/* Recipients List */}
      <div className="lux-card">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : filteredRecipients.length === 0 ? (
          <div className="text-center py-8">
            <Mail size={48} className="mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No recipients found</h3>
            <p className="text-gray-600 mb-4">
              {search || selectedType ? 'Try adjusting your filters.' : 'Get started by adding your first recipient.'}
            </p>
            {!search && !selectedType && (
              <Button onClick={() => setShowModal(true)}>
                <Plus size={16} className="mr-2" />
                Add Recipient
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Recipient
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Linked Directorate
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredRecipients.map((recipient) => (
                  <tr key={recipient.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                            <span className="text-sm font-medium text-gray-700">
                              {recipient.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                            </span>
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {recipient.name}
                          </div>
                          {recipient.title && (
                            <div className="text-sm text-gray-500">
                              {recipient.title}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        <div className="flex items-center gap-1">
                          <Mail size={14} />
                          {recipient.email}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-full ${getTypeColor(recipient.recipient_type)}`}>
                        {getTypeIcon(recipient.recipient_type)}
                        {recipient.get_recipient_type_display?.() || recipient.recipient_type}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {recipient.linked_directorate_name || '—'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingRecipient(recipient)
                            setShowModal(true)
                          }}
                        >
                          <Edit size={14} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeletingRecipient(recipient)}
                          className="text-red-600 hover:text-red-900"
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      <AlertRecipientModal
        open={showModal}
        onClose={() => {
          setShowModal(false)
          setEditingRecipient(null)
        }}
        initial={editingRecipient}
        directorates={directorates}
      />

      <ConfirmModal
        isOpen={!!deletingRecipient}
        onClose={() => setDeletingRecipient(null)}
        onConfirm={() => deleteMutation.mutate(deletingRecipient.id)}
        title="Delete Alert Recipient"
        message={`Are you sure you want to delete ${deletingRecipient?.name}? This action cannot be undone.`}
        confirmText="Delete"
        confirmVariant="danger"
        loading={deleteMutation.isPending}
      />
    </div>
  )
}