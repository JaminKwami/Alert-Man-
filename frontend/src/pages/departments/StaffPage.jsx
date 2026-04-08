import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Users, Plus, Edit, Trash2, Upload, Download, Search, Building, Mail, Phone } from 'lucide-react'
import { staffService, departmentService } from '../../services'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/ui/Toast'
import Button from '../../components/ui/Button'
import { Modal, ConfirmModal } from '../../components/ui/Modal'
import { Input, Textarea } from '../../components/ui/Input'
import Spinner from '../../components/ui/Spinner'

function StaffModal({ open, onClose, initial, directorates }) {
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
        return staffService.update(initial.id, data)
      } else {
        return staffService.create(data)
      }
    },
    onSuccess: () => {
      onClose()
      queryClient.invalidateQueries({ queryKey: ['staff'] })
      addToast({ type: 'success', title: isEdit ? 'Staff member updated' : 'Staff member created' })
    },
    onError: (err) => {
      const msg = err?.response?.data ? JSON.stringify(err.response.data) : 'Could not save staff member.'
      addToast({ type: 'error', title: 'Error', message: msg })
    },
  })

  const directorateOptions = directorates.map(d => ({
    value: d.id,
    label: `${d.name} (${d.division_name || 'No Division'})`
  }))

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={isEdit ? 'Edit Staff Member' : 'Add Staff Member'}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={mutation.isPending} onClick={handleSubmit(d => mutation.mutate(d))}>
            {isEdit ? 'Save Changes' : 'Add Staff Member'}
          </Button>
        </>
      }
    >
      <form className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
              Full Name *
            </label>
            <Input
              {...register('full_name', { required: 'Full name is required' })}
              placeholder="Enter full name"
              error={errors.full_name?.message}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
              Email Address *
            </label>
            <Input
              type="email"
              {...register('email', { required: 'Email is required' })}
              placeholder="Enter email address"
              error={errors.email?.message}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
              Position
            </label>
            <Input
              {...register('position')}
              placeholder="Job title or position"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
              Phone Number
            </label>
            <Input
              {...register('phone')}
              placeholder="Phone number"
            />
          </div>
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
      </form>
    </Modal>
  )
}

function CSVImportModal({ open, onClose }) {
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState([])
  const [isProcessing, setIsProcessing] = useState(false)

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0]
    if (selectedFile) {
      setFile(selectedFile)
      parseCSV(selectedFile)
    }
  }

  const parseCSV = (file) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target.result
      const lines = text.split('\n').filter(line => line.trim())
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase())

      // Expected headers: full_name, email, position, phone, directorate_name
      const expectedHeaders = ['full_name', 'email', 'position', 'phone', 'directorate_name']
      const headerMap = {}

      expectedHeaders.forEach(expected => {
        const index = headers.findIndex(h => h.includes(expected) || expected.includes(h))
        if (index !== -1) {
          headerMap[expected] = index
        }
      })

      const data = lines.slice(1).map((line, index) => {
        const values = line.split(',').map(v => v.trim().replace(/"/g, ''))
        return {
          id: index + 1,
          full_name: values[headerMap.full_name] || '',
          email: values[headerMap.email] || '',
          position: values[headerMap.position] || '',
          phone: values[headerMap.phone] || '',
          directorate_name: values[headerMap.directorate_name] || '',
          errors: []
        }
      })

      setPreview(data)
    }
    reader.readAsText(file)
  }

  const validatePreview = async () => {
    setIsProcessing(true)
    try {
      // Get all directorates for validation
      const directorates = await departmentService.list().then(d => d.results || d)

      const validated = preview.map(row => {
        const errors = []

        if (!row.full_name) errors.push('Full name is required')
        if (!row.email) errors.push('Email is required')
        else if (!row.email.includes('@')) errors.push('Invalid email format')

        const directorate = directorates.find(d =>
          d.name.toLowerCase() === row.directorate_name.toLowerCase()
        )
        if (!directorate) errors.push(`Directorate "${row.directorate_name}" not found`)

        return { ...row, directorate_id: directorate?.id, errors }
      })

      setPreview(validated)
    } catch (error) {
      addToast({ type: 'error', title: 'Validation failed', message: 'Could not validate directorates' })
    } finally {
      setIsProcessing(false)
    }
  }

  const importData = async () => {
    setIsProcessing(true)
    try {
      const validData = preview.filter(row => row.errors.length === 0)

      for (const row of validData) {
        await staffService.create({
          full_name: row.full_name,
          email: row.email,
          position: row.position,
          phone: row.phone,
          directorate: row.directorate_id
        })
      }

      queryClient.invalidateQueries({ queryKey: ['staff'] })
      addToast({
        type: 'success',
        title: 'Import completed',
        message: `Successfully imported ${validData.length} staff members`
      })
      onClose()
      setFile(null)
      setPreview([])
    } catch (error) {
      addToast({ type: 'error', title: 'Import failed', message: 'Some staff members could not be imported' })
    } finally {
      setIsProcessing(false)
    }
  }

  const downloadTemplate = () => {
    const csvContent = 'full_name,email,position,phone,directorate_name\nJohn Doe,john@example.com,Manager,123-456-7890,IT Directorate\nJane Smith,jane@example.com,Assistant,987-654-3210,HR Directorate'
    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'staff_import_template.csv'
    a.click()
    window.URL.revokeObjectURL(url)
  }

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title="Import Staff from CSV"
      size="xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          {preview.length > 0 && (
            <>
              <Button variant="outline" onClick={validatePreview} loading={isProcessing}>
                Validate
              </Button>
              <Button
                variant="primary"
                onClick={importData}
                loading={isProcessing}
                disabled={preview.some(row => row.errors.length > 0)}
              >
                Import Valid Records ({preview.filter(row => row.errors.length === 0).length})
              </Button>
            </>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-4 p-4 bg-blue-50 rounded-lg">
          <Download size={20} className="text-blue-600" />
          <div>
            <p className="font-medium text-blue-900">Download Template</p>
            <p className="text-sm text-blue-700">Get a sample CSV file with the correct format</p>
          </div>
          <Button variant="outline" size="sm" onClick={downloadTemplate}>
            Download
          </Button>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
            Select CSV File
          </label>
          <input
            type="file"
            accept=".csv"
            onChange={handleFileChange}
            className="lux-input"
          />
          <p className="text-xs text-gray-500 mt-1">
            CSV should have columns: full_name, email, position, phone, directorate_name
          </p>
        </div>

        {preview.length > 0 && (
          <div>
            <h3 className="font-medium mb-2">Preview ({preview.length} records)</h3>
            <div className="max-h-60 overflow-y-auto border rounded">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="p-2 text-left">Name</th>
                    <th className="p-2 text-left">Email</th>
                    <th className="p-2 text-left">Position</th>
                    <th className="p-2 text-left">Directorate</th>
                    <th className="p-2 text-left">Errors</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.map(row => (
                    <tr key={row.id} className="border-t">
                      <td className="p-2">{row.full_name}</td>
                      <td className="p-2">{row.email}</td>
                      <td className="p-2">{row.position}</td>
                      <td className="p-2">{row.directorate_name}</td>
                      <td className="p-2">
                        {row.errors.length > 0 && (
                          <span className="text-red-600 text-xs">
                            {row.errors.join(', ')}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}

export default function StaffPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { addToast } = useToast()
  const queryClient = useQueryClient()

  const [search, setSearch] = useState('')
  const [selectedDirectorate, setSelectedDirectorate] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [showImportModal, setShowImportModal] = useState(false)
  const [editingStaff, setEditingStaff] = useState(null)
  const [deletingStaff, setDeletingStaff] = useState(null)

  const { data: staffData, isLoading } = useQuery({
    queryKey: ['staff', { search, directorate: selectedDirectorate }],
    queryFn: () => staffService.list({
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

  const directorates = directoratesData || []

  const deleteMutation = useMutation({
    mutationFn: (id) => staffService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff'] })
      addToast({ type: 'success', title: 'Staff member deleted' })
      setDeletingStaff(null)
    },
    onError: () => {
      addToast({ type: 'error', title: 'Could not delete staff member' })
    },
  })

  const filteredStaff = staffData || []

  const canManageStaff = user?.role === 'admin' || user?.role === 'directorate_secretary'

  if (!canManageStaff) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Users size={48} className="mx-auto text-gray-400 mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">Only administrators and directorate secretaries can manage staff.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Staff Management
          </h1>
          <p className="text-gray-600">Manage staff members and their contact information</p>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" onClick={() => setShowImportModal(true)}>
            <Upload size={16} className="mr-2" />
            Import CSV
          </Button>
          <Button onClick={() => setShowModal(true)}>
            <Plus size={16} className="mr-2" />
            Add Staff
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search staff..."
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

      {/* Staff List */}
      <div className="lux-card">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : filteredStaff.length === 0 ? (
          <div className="text-center py-8">
            <Users size={48} className="mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No staff members found</h3>
            <p className="text-gray-600 mb-4">
              {search || selectedDirectorate ? 'Try adjusting your filters.' : 'Get started by adding your first staff member.'}
            </p>
            {!search && !selectedDirectorate && (
              <Button onClick={() => setShowModal(true)}>
                <Plus size={16} className="mr-2" />
                Add Staff Member
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Staff Member
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Directorate
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredStaff.map((staff) => (
                  <tr key={staff.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                            <span className="text-sm font-medium text-gray-700">
                              {staff.full_name.split(' ').map(n => n[0]).join('').toUpperCase()}
                            </span>
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {staff.full_name}
                          </div>
                          {staff.position && (
                            <div className="text-sm text-gray-500">
                              {staff.position}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        <div className="flex items-center gap-1">
                          <Mail size={14} />
                          {staff.email}
                        </div>
                      </div>
                      {staff.phone && (
                        <div className="text-sm text-gray-500 mt-1">
                          <div className="flex items-center gap-1">
                            <Phone size={14} />
                            {staff.phone}
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {staff.directorate_name}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        staff.is_active
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {staff.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingStaff(staff)
                            setShowModal(true)
                          }}
                        >
                          <Edit size={14} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeletingStaff(staff)}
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
      <StaffModal
        open={showModal}
        onClose={() => {
          setShowModal(false)
          setEditingStaff(null)
        }}
        initial={editingStaff}
        directorates={directorates}
      />

      <CSVImportModal
        open={showImportModal}
        onClose={() => {
          setShowImportModal(false)
          setFile(null)
          setPreview([])
        }}
      />

      <ConfirmModal
        isOpen={!!deletingStaff}
        onClose={() => setDeletingStaff(null)}
        onConfirm={() => deleteMutation.mutate(deletingStaff.id)}
        title="Delete Staff Member"
        message={`Are you sure you want to delete ${deletingStaff?.full_name}? This action cannot be undone.`}
        confirmText="Delete"
        confirmVariant="danger"
        loading={deleteMutation.isPending}
      />
    </div>
  )
}