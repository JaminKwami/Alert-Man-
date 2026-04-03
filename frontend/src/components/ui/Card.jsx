import clsx from 'clsx'
import { Link } from 'react-router-dom'

export function StatCard({ label, value, delta, deltaLabel, icon, iconStyle, colorStyle, to, hint }) {
  const inner = (
    <div
      className={clsx('lux-card p-[18px]', to && 'cursor-pointer transition-shadow hover:shadow-lux-md')}
      style={colorStyle}
    >
      <div className="flex items-start justify-between mb-3">
        <p
          className="text-[12px] font-[500] uppercase tracking-[0.04em]"
          style={{ color: 'var(--text-tertiary)' }}
        >
          {label}
        </p>
        {icon && (
          <div
            className="w-8 h-8 rounded-[10px] flex items-center justify-center text-base"
            style={iconStyle || { background: 'var(--border-subtle)' }}
          >
            {icon}
          </div>
        )}
      </div>
      <p
        className="text-[28px] font-[700] tracking-[-0.04em] leading-none"
        style={{ color: 'var(--text-primary)' }}
      >
        {value ?? '—'}
      </p>
      {(delta !== undefined || deltaLabel) && (
        <p
          className={clsx(
            'text-[12px] font-[500] mt-1.5',
            delta > 0 && '!text-[var(--accent-green)]',
            delta < 0 && '!text-[var(--accent-red)]',
          )}
          style={{ color: 'var(--text-tertiary)' }}
        >
          {delta > 0 ? '↑' : delta < 0 ? '↓' : ''} {deltaLabel || Math.abs(delta)}
        </p>
      )}
      {hint && (
        <p className="text-[11.5px] mt-1" style={{ color: 'var(--text-tertiary)' }}>{hint}</p>
      )}
    </div>
  )

  if (to) {
    return (
      <Link to={to} className="block no-underline" style={{ color: 'inherit' }}>
        {inner}
      </Link>
    )
  }
  return inner
}

export function Card({ children, className, header, footer, style }) {
  return (
    <div
      className={clsx('lux-card', className)}
      style={style}
    >
      {header && (
        <div
          className="px-5 py-3.5 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {header}
        </div>
      )}
      <div className="p-5">
        {children}
      </div>
      {footer && (
        <div
          className="px-5 py-3 border-t"
          style={{
            borderColor: 'var(--border-subtle)',
            background: 'var(--bg-surface-alt)',
          }}
        >
          {footer}
        </div>
      )}
    </div>
  )
}
