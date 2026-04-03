import { useEffect, useCallback } from 'react'
import { X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  icon,
  iconStyle,
  children,
  size = 'md',
  footer,
}) {
  const open = isOpen
  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape') onClose?.()
  }, [onClose])

  useEffect(() => {
    if (open) document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, handleKeyDown])

  const widthMap = {
    sm: 'max-w-[360px]',
    md: 'max-w-[480px]',
    lg: 'max-w-[640px]',
    xl: 'max-w-[800px]',
  }

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={(e) => e.target === e.currentTarget && onClose?.()}
        >
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            style={{ background: 'var(--bg-overlay)' }}
          />

          {/* Panel */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: [0.34, 1.2, 0.64, 1] }}
            className={`relative w-full ${widthMap[size]} rounded-[28px] overflow-hidden flex flex-col`}
            style={{
              background: 'var(--bg-sheet)',
              backdropFilter: 'var(--blur-md)',
              WebkitBackdropFilter: 'var(--blur-md)',
              boxShadow: 'var(--shadow-lg)',
              border: '0.5px solid var(--border-subtle)',
              maxHeight: 'calc(100vh - 64px)',
            }}
          >
            {/* Close button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 w-7 h-7 flex items-center justify-center rounded-full transition-colors z-10"
              style={{ background: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
              aria-label="Close"
            >
              <X size={13} />
            </button>

            {/* Header */}
            {(icon || title) && (
              <div className="px-6 pt-6 pb-4 text-center">
                {icon && (
                  <div
                    className="w-12 h-12 mx-auto mb-3 rounded-[14px] flex items-center justify-center text-2xl"
                    style={iconStyle || { background: 'var(--accent-blue-bg)' }}
                  >
                    {icon}
                  </div>
                )}
                {title && (
                  <h2
                    className="text-[16px] font-[700] tracking-[-0.02em]"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {title}
                  </h2>
                )}
                {description && (
                  <p className="text-[13px] mt-1.5 leading-snug"
                    style={{ color: 'var(--text-secondary)' }}>
                    {description}
                  </p>
                )}
              </div>
            )}

            {/* Body */}
            <div className="px-6 pb-6 overflow-y-auto flex-1">
              {children}
            </div>

            {/* Footer */}
            {footer && (
              <div
                className="flex items-center justify-end gap-3 px-6 pb-5 pt-1"
              >
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

// Confirm dialog helper
export function ConfirmModal({ isOpen, onClose, onConfirm, title, message, confirmText, confirmLabel, danger, loading }) {
  const label = confirmText || confirmLabel || 'Confirm'
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      description={message}
      icon={danger ? '⚠️' : '❓'}
      iconStyle={{
        background: danger ? 'var(--accent-red-bg)' : 'var(--accent-orange-bg)'
      }}
    >
      {/* Edge-to-edge CTA row — negative margins escape the px-6 body padding */}
      <div
        className="grid grid-cols-2 -mx-6 -mb-6 mt-4"
        style={{ borderTop: '1px solid var(--border-subtle)' }}
      >
        <button
          onClick={onClose}
          disabled={loading}
          className="py-3.5 text-center font-[500] text-[14px] transition-colors disabled:opacity-50"
          style={{
            color: 'var(--text-secondary)',
            borderRight: '1px solid var(--border-subtle)',
          }}
        >
          Cancel
        </button>
        <button
          onClick={() => onConfirm()}
          disabled={loading}
          className="py-3.5 text-center font-[600] text-[14px] transition-colors disabled:opacity-50"
          style={{ color: danger ? 'var(--accent-red)' : 'var(--accent-blue)' }}
        >
          {loading ? 'Please wait…' : label}
        </button>
      </div>
    </Modal>
  )
}
