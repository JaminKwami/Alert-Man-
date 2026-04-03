import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

const SHORTCUTS = [
  { keys: ['?'], description: 'Show / hide this help' },
  { keys: ['N'], description: 'New correspondence' },
  { keys: ['/'], description: 'Focus search' },
  { keys: ['Esc'], description: 'Close dialog / panel' },
  { keys: ['G', 'H'], description: 'Go to Dashboard' },
  { keys: ['G', 'C'], description: 'Go to Correspondence' },
  { keys: ['G', 'N'], description: 'Go to Notifications' },
  { keys: ['G', 'R'], description: 'Go to Reports' },
]

function KeyChip({ children }) {
  return (
    <kbd
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 28,
        height: 24,
        padding: '0 6px',
        borderRadius: 6,
        fontSize: 11,
        fontFamily: 'var(--font-mono, ui-monospace, monospace)',
        fontWeight: 600,
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border-subtle)',
        boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
        color: 'var(--text-secondary)',
      }}
    >
      {children}
    </kbd>
  )
}

export default function KeyboardShortcuts() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const [pending, setPending] = useState(null) // for 2-stroke shortcuts (G+H etc.)

  const handleKey = useCallback(
    (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase()
      const isEditing = tag === 'input' || tag === 'textarea' || tag === 'select' ||
        document.activeElement?.isContentEditable

      // Always allow Escape
      if (e.key === 'Escape') {
        setOpen(false)
        setPending(null)
        return
      }

      // ? to toggle help (works even in inputs so users can always find help)
      if (e.key === '?' && !isEditing) {
        e.preventDefault()
        setOpen(o => !o)
        setPending(null)
        return
      }

      // Block all other shortcuts when editing
      if (isEditing) return

      // Handle 2-stroke sequences
      if (pending === 'g') {
        setPending(null)
        switch (e.key.toLowerCase()) {
          case 'h': navigate('/'); break
          case 'c': navigate('/correspondence'); break
          case 'n': navigate('/notifications'); break
          case 'r': navigate('/reports'); break
        }
        return
      }

      switch (e.key) {
        case 'g':
          setPending('g')
          // Clear pending after 1.5s if no follow-up
          setTimeout(() => setPending(p => p === 'g' ? null : p), 1500)
          break
        case 'n':
          e.preventDefault()
          navigate('/correspondence/new')
          break
        case '/':
          e.preventDefault()
          // Focus the search input in TopBar if present
          const searchEl = document.querySelector('[data-search-input]')
          if (searchEl) searchEl.focus()
          break
      }
    },
    [navigate, pending]
  )

  useEffect(() => {
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [handleKey])

  if (!open) return null

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={() => setOpen(false)}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.45)',
          backdropFilter: 'blur(4px)',
          zIndex: 9998,
        }}
      />

      {/* Panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Keyboard shortcuts"
        style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 9999,
          width: 420,
          maxWidth: '90vw',
          background: 'var(--bg-surface)',
          borderRadius: 16,
          border: '1px solid var(--border-subtle)',
          boxShadow: '0 24px 64px rgba(0,0,0,0.25)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '18px 20px 14px',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>
            Keyboard Shortcuts
          </span>
          <button
            onClick={() => setOpen(false)}
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              border: 'none',
              background: 'var(--bg-elevated)',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              fontSize: 16,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            ×
          </button>
        </div>

        {/* Shortcut list */}
        <div style={{ padding: '12px 20px 20px' }}>
          {SHORTCUTS.map((s, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '9px 0',
                borderBottom: i < SHORTCUTS.length - 1 ? '1px solid var(--border-subtle)' : 'none',
              }}
            >
              <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                {s.description}
              </span>
              <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                {s.keys.map((k, ki) => (
                  <>
                    <KeyChip key={k}>{k}</KeyChip>
                    {ki < s.keys.length - 1 && (
                      <span key={`plus-${ki}`} style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>then</span>
                    )}
                  </>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer hint */}
        <div
          style={{
            padding: '10px 20px',
            background: 'var(--bg-elevated)',
            borderTop: '1px solid var(--border-subtle)',
            fontSize: 11,
            color: 'var(--text-tertiary)',
            textAlign: 'center',
          }}
        >
          Press <KeyChip>?</KeyChip> anywhere to open this panel
        </div>
      </div>
    </>
  )
}
