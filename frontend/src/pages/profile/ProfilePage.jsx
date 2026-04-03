import { useRef } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useAuth } from '../../context/AuthContext'
import { authService } from '../../services'
import { useToast } from '../../components/ui/Toast'
import Button from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Avatar } from '../../components/ui/Avatar'
import Badge from '../../components/ui/Badge'
import { Camera, Shield, Mail, Hash, Phone } from 'lucide-react'

const ROLE_LABELS = {
  admin: 'Administrator',
  registry_officer: 'Registry Officer',
  directorate_secretary: 'Directorate Secretary',
  directorate_head: 'Directorate Head',
  staff: 'Staff',
  management: 'Management',
}

export default function ProfilePage() {
  const { user, refreshUser } = useAuth()
  const { addToast } = useToast()
  const fileRef = useRef()

  const profileForm = useForm({
    defaultValues: {
      full_name: user?.full_name || '',
      phone_number: user?.phone_number || '',
    },
  })

  const passwordForm = useForm()

  const profileMutation = useMutation({
    mutationFn: (data) => authService.updateProfile(data),
    onSuccess: async () => {
      await refreshUser()
      addToast({ type: 'success', title: 'Profile updated' })
    },
    onError: (err) => {
      const msg = err?.response?.data ? JSON.stringify(err.response.data) : 'Could not update profile.'
      addToast({ type: 'error', title: 'Error', message: msg })
    },
  })

  const avatarMutation = useMutation({
    mutationFn: (file) => {
      const form = new FormData()
      form.append('avatar', file)
      return authService.updateProfile(form)
    },
    onSuccess: async () => {
      await refreshUser()
      addToast({ type: 'success', title: 'Avatar updated' })
    },
  })

  const passwordMutation = useMutation({
    mutationFn: (data) => authService.changePassword(data),
    onSuccess: () => {
      passwordForm.reset()
      addToast({ type: 'success', title: 'Password changed successfully' })
    },
    onError: (err) => {
      const msg = err?.response?.data?.old_password?.[0]
        || err?.response?.data?.new_password?.[0]
        || 'Could not change password.'
      addToast({ type: 'error', title: 'Error', message: msg })
    },
  })

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0]
    if (file) avatarMutation.mutate(file)
    e.target.value = ''
  }

  if (!user) return null

  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-[22px] font-[600] tracking-[-0.02em]" style={{ color: 'var(--text-primary)' }}>
          My Profile
        </h1>
        <p className="text-[13px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
          Manage your account details and password
        </p>
      </div>

      {/* Avatar + Role card */}
      <div className="lux-card p-6 flex items-center gap-5">
        <div className="relative flex-shrink-0">
          <Avatar name={user.full_name} src={user.avatar} size="xl" />
          <button
            onClick={() => fileRef.current?.click()}
            className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full shadow-lux-md flex items-center justify-center"
            style={{ background: 'var(--accent-blue)' }}
            title="Change avatar"
          >
            <Camera size={12} style={{ color: 'white' }} />
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={handleAvatarChange} />
        </div>

        <div className="flex-1 min-w-0">
          <h2 className="text-[18px] font-[600]" style={{ color: 'var(--text-primary)' }}>
            {user.full_name}
          </h2>
          <p className="text-[13px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {user.email}
          </p>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-[12px] font-[600] px-2 py-0.5 rounded-lg flex items-center gap-1"
              style={{ background: 'var(--bg-tinted-blue)', color: 'var(--accent-blue)' }}>
              <Shield size={10} />
              {ROLE_LABELS[user.role] || user.role}
            </span>
            {user.department_name && (
              <span className="text-[12px] px-2 py-0.5 rounded-lg"
                style={{ background: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>
                {user.department_name}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Info fields */}
      <div className="lux-card p-5">
        <h3 className="text-[12px] font-[600] uppercase tracking-widest mb-4"
          style={{ color: 'var(--text-tertiary)' }}>
          Account Info
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-2">
            <Mail size={13} style={{ color: 'var(--text-tertiary)' }} />
            <div>
              <p className="text-[11px] font-[500]" style={{ color: 'var(--text-tertiary)' }}>Email</p>
              <p className="text-[13px]" style={{ color: 'var(--text-primary)' }}>{user.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Hash size={13} style={{ color: 'var(--text-tertiary)' }} />
            <div>
              <p className="text-[11px] font-[500]" style={{ color: 'var(--text-tertiary)' }}>Staff ID</p>
              <p className="text-[13px] font-mono" style={{ color: 'var(--text-primary)' }}>
                {user.staff_id || '—'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Phone size={13} style={{ color: 'var(--text-tertiary)' }} />
            <div>
              <p className="text-[11px] font-[500]" style={{ color: 'var(--text-tertiary)' }}>Phone</p>
              <p className="text-[13px]" style={{ color: 'var(--text-primary)' }}>
                {user.phone_number || '—'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Edit profile */}
      <div className="lux-card p-5">
        <h3 className="text-[12px] font-[600] uppercase tracking-widest mb-4"
          style={{ color: 'var(--text-tertiary)' }}>
          Edit Profile
        </h3>
        <form
          onSubmit={profileForm.handleSubmit(d => profileMutation.mutate(d))}
          className="space-y-4"
        >
          <Input
            label="Full Name"
            {...profileForm.register('full_name', { required: true })}
          />
          <Input
            label="Phone Number"
            {...profileForm.register('phone_number')}
            placeholder="+233 XX XXX XXXX"
          />
          <div className="flex justify-end pt-1">
            <Button type="submit" variant="primary" size="sm" loading={profileMutation.isPending}>
              Save Changes
            </Button>
          </div>
        </form>
      </div>

      {/* Change password */}
      <div className="lux-card p-5">
        <h3 className="text-[12px] font-[600] uppercase tracking-widest mb-4"
          style={{ color: 'var(--text-tertiary)' }}>
          Change Password
        </h3>
        <form
          onSubmit={passwordForm.handleSubmit(d => passwordMutation.mutate(d))}
          className="space-y-4"
        >
          <Input
            label="Current Password"
            type="password"
            {...passwordForm.register('old_password', { required: 'Required' })}
            error={passwordForm.formState.errors.old_password?.message}
          />
          <Input
            label="New Password"
            type="password"
            {...passwordForm.register('new_password', {
              required: 'Required',
              minLength: { value: 8, message: 'Min 8 characters' },
            })}
            error={passwordForm.formState.errors.new_password?.message}
          />
          <Input
            label="Confirm New Password"
            type="password"
            {...passwordForm.register('confirm_password', {
              required: 'Required',
              validate: v => v === passwordForm.watch('new_password') || 'Passwords do not match',
            })}
            error={passwordForm.formState.errors.confirm_password?.message}
          />
          <div className="flex justify-end pt-1">
            <Button type="submit" variant="primary" size="sm" loading={passwordMutation.isPending}>
              Change Password
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
