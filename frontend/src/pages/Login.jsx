import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useAuth } from '../context/AuthContext'
import { Eye, EyeOff, Mail, Lock } from 'lucide-react'

export default function LoginPage() {
  const { login } = useAuth()
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm()

  const onSubmit = async (data) => {
    setError('')
    try {
      await login(data.email, data.password)
    } catch (err) {
      const msg = err.response?.data?.detail || err.response?.data?.non_field_errors?.[0]
      setError(msg || 'Invalid email or password. Please try again.')
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: 'var(--bg-base)' }}
    >
      {/* Card */}
      <div
        className="w-full max-w-[400px] rounded-[28px] overflow-hidden"
        style={{
          background: 'var(--bg-sheet)',
          backdropFilter: 'var(--blur-md)',
          WebkitBackdropFilter: 'var(--blur-md)',
          boxShadow: 'var(--shadow-lg)',
          border: '0.5px solid var(--border-subtle)',
        }}
      >
        {/* Header */}
        <div className="px-8 pt-8 pb-6 text-center">
          <div
            className="w-14 h-14 rounded-[16px] mx-auto mb-5 flex items-center justify-center text-white text-xl font-bold"
            style={{ background: 'linear-gradient(135deg, var(--accent-indigo) 0%, var(--accent-blue) 100%)' }}
          >
            AM
          </div>
          <h1
            className="text-[22px] font-[700] tracking-[-0.03em]"
            style={{ color: 'var(--text-primary)' }}
          >
            Alert Man
          </h1>
          <p
            className="text-[14px] mt-1.5 leading-snug"
            style={{ color: 'var(--text-secondary)' }}
          >
            Office Correspondence Tracking System
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="px-8 pb-8 space-y-4">
          {error && (
            <div
              className="px-4 py-3 rounded-[12px] text-[13px]"
              style={{ background: 'var(--accent-red-bg)', color: 'var(--accent-red)' }}
            >
              {error}
            </div>
          )}

          {/* Email */}
          <div className="flex flex-col gap-1.5">
            <label
              className="text-[13px] font-[500]"
              style={{ color: 'var(--text-primary)' }}
            >
              Email Address
            </label>
            <div className="relative flex items-center">
              <Mail
                size={15}
                className="absolute left-3 pointer-events-none"
                style={{ color: 'var(--text-tertiary)' }}
              />
              <input
                type="email"
                placeholder="you@office.org"
                autoComplete="email"
                className="lux-input pl-9"
                {...register('email', {
                  required: 'Email is required',
                  pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' }
                })}
              />
            </div>
            {errors.email && (
              <p className="text-[12px]" style={{ color: 'var(--accent-red)' }}>
                {errors.email.message}
              </p>
            )}
          </div>

          {/* Password */}
          <div className="flex flex-col gap-1.5">
            <label
              className="text-[13px] font-[500]"
              style={{ color: 'var(--text-primary)' }}
            >
              Password
            </label>
            <div className="relative flex items-center">
              <Lock
                size={15}
                className="absolute left-3 pointer-events-none"
                style={{ color: 'var(--text-tertiary)' }}
              />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                autoComplete="current-password"
                className="lux-input pl-9 pr-9"
                {...register('password', { required: 'Password is required' })}
              />
              <button
                type="button"
                onClick={() => setShowPassword(s => !s)}
                className="absolute right-3"
                style={{ color: 'var(--text-tertiary)' }}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {errors.password && (
              <p className="text-[12px]" style={{ color: 'var(--accent-red)' }}>
                {errors.password.message}
              </p>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="lux-btn lux-btn-primary lux-btn-md w-full mt-2 font-semibold"
          >
            {isSubmitting ? (
              <span className="lux-spinner w-4 h-4" />
            ) : 'Sign In'}
          </button>
        </form>

        {/* Footer note */}
        <div
          className="px-8 py-3 text-center border-t"
          style={{
            borderColor: 'var(--border-subtle)',
            background: 'var(--bg-surface-alt)',
          }}
        >
          <p className="text-[12px]" style={{ color: 'var(--text-tertiary)' }}>
            Internal use only. Contact your administrator if you need access.
          </p>
        </div>
      </div>
    </div>
  )
}
