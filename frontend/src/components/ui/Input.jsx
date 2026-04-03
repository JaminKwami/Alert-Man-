import { forwardRef, useState, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import clsx from 'clsx'

export const Input = forwardRef(function Input({
  label, hint, error, prefix, suffix, className, containerClassName, ...props
}, ref) {
  return (
    <div className={clsx('flex flex-col gap-1.5', containerClassName)}>
      {label && (
        <label className="text-[13px] font-[500]" style={{ color: 'var(--text-primary)' }}>
          {label}
          {props.required && <span style={{ color: 'var(--accent-red)' }}> *</span>}
        </label>
      )}
      <div className="relative flex items-center">
        {prefix && (
          <span
            className="absolute left-3 text-[15px] pointer-events-none"
            style={{ color: 'var(--text-tertiary)' }}
          >
            {prefix}
          </span>
        )}
        <input
          ref={ref}
          className={clsx(
            'lux-input',
            prefix && 'pl-9',
            suffix && 'pr-9',
            error && '!border-[var(--accent-red)] focus:!shadow-[0_0_0_3px_var(--accent-red-bg)]',
            className
          )}
          {...props}
        />
        {suffix && (
          <span
            className="absolute right-3 text-[15px] pointer-events-none"
            style={{ color: 'var(--text-tertiary)' }}
          >
            {suffix}
          </span>
        )}
      </div>
      {error && (
        <p className="text-[12px]" style={{ color: 'var(--accent-red)' }}>{error}</p>
      )}
      {hint && !error && (
        <p className="text-[12px]" style={{ color: 'var(--text-tertiary)' }}>{hint}</p>
      )}
    </div>
  )
})

export const Textarea = forwardRef(function Textarea({
  label, hint, error, className, containerClassName, ...props
}, ref) {
  return (
    <div className={clsx('flex flex-col gap-1.5', containerClassName)}>
      {label && (
        <label className="text-[13px] font-[500]" style={{ color: 'var(--text-primary)' }}>
          {label}
          {props.required && <span style={{ color: 'var(--accent-red)' }}> *</span>}
        </label>
      )}
      <textarea
        ref={ref}
        className={clsx(
          'lux-input resize-vertical min-h-[88px] h-auto py-3',
          error && '!border-[var(--accent-red)]',
          className
        )}
        {...props}
      />
      {error && (
        <p className="text-[12px]" style={{ color: 'var(--accent-red)' }}>{error}</p>
      )}
      {hint && !error && (
        <p className="text-[12px]" style={{ color: 'var(--text-tertiary)' }}>{hint}</p>
      )}
    </div>
  )
})

export const Select = forwardRef(function Select({
  label, hint, error, className, containerClassName, options, children,
  value, defaultValue, onChange, name, required, disabled,
}, ref) {
  // Build option list from either `options` prop or `children` <option> elements
  const optionList = options
    ? options
    : (Array.isArray(children) ? children : [children])
        .flat()
        .filter(Boolean)
        .map(child => ({ value: child.props?.value ?? '', label: child.props?.children ?? '' }))

  const [open, setOpen] = useState(false)
  const [internalValue, setInternalValue] = useState(defaultValue ?? '')
  const controlled = value !== undefined
  const current = controlled ? value : internalValue

  const containerRef = useRef(null)
  const triggerRef = useRef(null)
  const panelRef = useRef(null)
  const hiddenRef = useRef(null)
  const [panelPos, setPanelPos] = useState({ top: 0, left: 0, width: 0 })

  const setRef = useCallback((el) => {
    hiddenRef.current = el
    if (typeof ref === 'function') ref(el)
    else if (ref) ref.current = el
  }, [ref])

  const computePos = useCallback(() => {
    if (!triggerRef.current) return
    const rect = triggerRef.current.getBoundingClientRect()
    const approxHeight = Math.min(240, optionList.length * 47 + 8)
    const spaceBelow = window.innerHeight - rect.bottom
    const top = spaceBelow >= approxHeight || spaceBelow >= rect.top
      ? rect.bottom + 5
      : rect.top - approxHeight - 5
    setPanelPos({ top, left: rect.left, width: rect.width })
  }, [optionList.length])

  const selectedLabel = optionList.find(o => String(o.value) === String(current))?.label || ''

  const choose = (val) => {
    if (!controlled) setInternalValue(val)
    if (hiddenRef.current) {
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype, 'value'
      ).set
      nativeInputValueSetter.call(hiddenRef.current, val)
      hiddenRef.current.dispatchEvent(new Event('input', { bubbles: true }))
      hiddenRef.current.dispatchEvent(new Event('change', { bubbles: true }))
    }
    if (onChange) onChange({ target: { name, value: val } })
    setOpen(false)
  }

  useEffect(() => {
    if (!open) return
    computePos()
    const handle = (e) => {
      if (
        containerRef.current && !containerRef.current.contains(e.target) &&
        panelRef.current && !panelRef.current.contains(e.target)
      ) setOpen(false)
    }
    document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [open, computePos])

  const handleKeyDown = (e) => {
    const idx = optionList.findIndex(o => String(o.value) === String(current))
    if (e.key === 'ArrowDown') { e.preventDefault(); choose(optionList[Math.min(idx + 1, optionList.length - 1)].value) }
    if (e.key === 'ArrowUp')   { e.preventDefault(); choose(optionList[Math.max(idx - 1, 0)].value) }
    if (e.key === 'Escape')    setOpen(false)
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(o => !o) }
  }

  return (
    <div className={clsx('flex flex-col gap-1.5 relative', containerClassName)} ref={containerRef}>
      {label && (
        <label className="text-[13px] font-[500]" style={{ color: 'var(--text-primary)' }}>
          {label}
          {required && <span style={{ color: 'var(--accent-red)' }}> *</span>}
        </label>
      )}

      <input
        ref={setRef}
        type="hidden"
        name={name}
        value={current}
        onChange={() => {}}
        required={required}
      />

      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onKeyDown={handleKeyDown}
        onClick={() => setOpen(o => !o)}
        className={clsx(
          'lux-select-trigger',
          open && 'lux-select-trigger--open',
          error && '!border-[var(--accent-red)]',
          className
        )}
      >
        <span className={clsx('text-[14.5px] font-[500] truncate text-left flex-1')}>
          {current
            ? <span style={{ color: 'var(--text-primary)' }}>{selectedLabel}</span>
            : <span style={{ color: 'var(--text-tertiary)' }}>Select…</span>
          }
        </span>
        <svg
          width="14" height="14" viewBox="0 0 14 14" fill="none"
          className={clsx('flex-shrink-0 transition-transform duration-200', open && 'rotate-180')}
          style={{ color: 'var(--text-tertiary)' }}
        >
          <path d="M3 5l4 4 4-4" stroke="currentColor" strokeWidth="1.6"
            strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && createPortal(
        <div
          ref={panelRef}
          role="listbox"
          className="lux-select-panel"
          style={{ position: 'fixed', top: panelPos.top, left: panelPos.left, width: panelPos.width, zIndex: 9999 }}
        >
          {optionList.map((opt, i) => {
            const isSelected = String(opt.value) === String(current)
            const isPlaceholder = opt.value === ''
            return (
              <div key={opt.value ?? i}>
                {i > 0 && <div className="lux-select-divider" />}
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => choose(opt.value)}
                  className={clsx('lux-select-option', isSelected && 'lux-select-option--selected')}
                >
                  <span className={clsx(
                    'flex-1 text-left text-[14px]',
                    isPlaceholder && 'opacity-40',
                    isSelected ? 'font-[600]' : 'font-[400]'
                  )}>
                    {opt.label}
                  </span>
                  {isSelected && (
                    <svg width="15" height="15" viewBox="0 0 15 15" fill="none"
                      style={{ color: 'var(--accent-blue)', flexShrink: 0 }}>
                      <path d="M2.5 7.5l3.5 3.5 6.5-7"
                        stroke="currentColor" strokeWidth="1.8"
                        strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </button>
              </div>
            )
          })}
        </div>,
        document.body
      )}

      {error && (
        <p className="text-[12px]" style={{ color: 'var(--accent-red)' }}>{error}</p>
      )}
      {hint && !error && (
        <p className="text-[12px]" style={{ color: 'var(--text-tertiary)' }}>{hint}</p>
      )}
    </div>
  )
})
