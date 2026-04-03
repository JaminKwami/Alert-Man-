import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, CheckCircle, AlertTriangle, XCircle, Info } from 'lucide-react'

let addToastFn = null
let toastCounter = 0

export function useToast() {
  return {
    success: (msg, title) => addToastFn?.({ type: 'success', message: msg, title }),
    error: (msg, title) => addToastFn?.({ type: 'error', message: msg, title }),
    warning: (msg, title) => addToastFn?.({ type: 'warning', message: msg, title }),
    info: (msg, title) => addToastFn?.({ type: 'info', message: msg, title }),
  }
}

const ICONS = {
  success: CheckCircle,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
}

const STYLES = {
  success: { iconBg: 'var(--accent-green-bg)', iconColor: '#1A8F3A' },
  error:   { iconBg: 'var(--accent-red-bg)',   iconColor: 'var(--accent-red)' },
  warning: { iconBg: 'var(--accent-orange-bg)', iconColor: 'var(--accent-orange)' },
  info:    { iconBg: 'var(--accent-blue-bg)',   iconColor: 'var(--accent-blue)' },
}

function Toast({ id, type, title, message, onDismiss }) {
  const Icon = ICONS[type]
  const s = STYLES[type]

  useEffect(() => {
    const t = setTimeout(() => onDismiss(id), 4000)
    return () => clearTimeout(t)
  }, [id, onDismiss])

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -10, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.96 }}
      transition={{ duration: 0.2, ease: [0.34, 1.2, 0.64, 1] }}
      className="flex items-start gap-3 p-3.5 rounded-[16px] max-w-[340px] w-full"
      style={{
        background: 'var(--bg-sheet)',
        backdropFilter: 'var(--blur-md)',
        WebkitBackdropFilter: 'var(--blur-md)',
        boxShadow: 'var(--shadow-md)',
        border: '0.5px solid var(--border-subtle)',
      }}
    >
      <div
        className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
        style={{ background: s.iconBg }}
      >
        <Icon size={14} style={{ color: s.iconColor }} />
      </div>
      <div className="flex-1 min-w-0 pt-0.5">
        {title && (
          <p className="text-[13.5px] font-[600]" style={{ color: 'var(--text-primary)' }}>{title}</p>
        )}
        <p className="text-[12.5px] leading-snug mt-0.5" style={{ color: 'var(--text-secondary)' }}>
          {message}
        </p>
      </div>
      <button
        onClick={() => onDismiss(id)}
        className="w-5 h-5 flex items-center justify-center rounded-full flex-shrink-0 mt-0.5"
        style={{ color: 'var(--text-tertiary)' }}
      >
        <X size={11} />
      </button>
    </motion.div>
  )
}

export function ToastContainer() {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => {
    setToasts(ts => ts.filter(t => t.id !== id))
  }, [])

  useEffect(() => {
    addToastFn = (toast) => {
      setToasts(ts => [...ts, { ...toast, id: ++toastCounter }])
    }
    return () => { addToastFn = null }
  }, [])

  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
      <AnimatePresence mode="popLayout">
        {toasts.map(t => (
          <div key={t.id} className="pointer-events-auto">
            <Toast {...t} onDismiss={dismiss} />
          </div>
        ))}
      </AnimatePresence>
    </div>
  )
}
