import clsx from 'clsx'

const PRIORITY_STYLES = {
  urgent: { background: 'var(--accent-red-bg)', color: 'var(--accent-red)' },
  high:   { background: 'var(--accent-orange-bg)', color: 'var(--accent-orange)' },
  normal: { background: 'var(--accent-blue-bg)', color: 'var(--accent-blue)' },
  low:    { background: 'var(--border-subtle)', color: 'var(--text-secondary)' },
}

const STATUS_STYLES = {
  pending:           { background: 'var(--accent-orange-bg)', color: 'var(--accent-orange)' },
  seen:              { background: 'var(--border-subtle)', color: 'var(--text-secondary)' },
  in_progress:       { background: 'var(--accent-blue-bg)', color: 'var(--accent-blue)' },
  forwarded:         { background: 'var(--accent-indigo-bg)', color: 'var(--accent-indigo)' },
  awaiting_response: { background: 'var(--accent-teal-bg)', color: 'var(--accent-teal)' },
  responded:         { background: 'var(--accent-green-bg)', color: 'var(--accent-green)' },
  completed:         { background: 'var(--accent-green-bg)', color: '#1A8F3A' },
  overdue:           { background: 'var(--accent-red-bg)', color: 'var(--accent-red)' },
  closed:            { background: 'var(--border-subtle)', color: 'var(--text-tertiary)' },
}

const TYPE_STYLES = {
  letter:   { background: 'var(--accent-blue-bg)', color: 'var(--accent-blue)' },
  memo:     { background: 'var(--accent-indigo-bg)', color: 'var(--accent-indigo)' },
  meeting_notice: { background: 'var(--accent-green-bg)', color: 'var(--accent-green)' },
  request:  { background: 'var(--accent-orange-bg)', color: 'var(--accent-orange)' },
  invitation: { background: 'var(--accent-pink-bg)', color: 'var(--accent-pink)' },
  internal: { background: 'var(--accent-teal-bg)', color: 'var(--accent-teal)' },
  other:    { background: 'var(--border-subtle)', color: 'var(--text-secondary)' },
}

const LABEL_MAP = {
  // priorities
  urgent: 'Urgent', high: 'High', normal: 'Normal', low: 'Low',
  // statuses
  pending: 'Pending', seen: 'Seen', in_progress: 'In Progress',
  forwarded: 'Forwarded', awaiting_response: 'Awaiting Response',
  responded: 'Responded', completed: 'Completed', overdue: 'Overdue', closed: 'Closed',
  // types
  letter: 'Letter', memo: 'Memo', meeting_notice: 'Meeting Notice',
  request: 'Request', invitation: 'Invitation', internal: 'Internal', other: 'Other',
}

export default function Badge({ variant = 'blue', value, children, dot, className }) {
  let style = {}

  if (value) {
    style = PRIORITY_STYLES[value] || STATUS_STYLES[value] || TYPE_STYLES[value] || {}
  } else {
    const styleMap = {
      blue:    { background: 'var(--accent-blue-bg)', color: 'var(--accent-blue)' },
      indigo:  { background: 'var(--accent-indigo-bg)', color: 'var(--accent-indigo)' },
      green:   { background: 'var(--accent-green-bg)', color: '#1A8F3A' },
      orange:  { background: 'var(--accent-orange-bg)', color: 'var(--accent-orange)' },
      red:     { background: 'var(--accent-red-bg)', color: 'var(--accent-red)' },
      pink:    { background: 'var(--accent-pink-bg)', color: 'var(--accent-pink)' },
      teal:    { background: 'var(--accent-teal-bg)', color: 'var(--accent-teal)' },
      neutral: { background: 'var(--border-subtle)', color: 'var(--text-secondary)' },
    }
    style = styleMap[variant] || styleMap.neutral
  }

  const label = value ? (LABEL_MAP[value] || value) : children

  return (
    <span
      className={clsx('lux-badge', className)}
      style={style}
    >
      {dot && (
        <span
          className="w-1.5 h-1.5 rounded-full"
          style={{ background: style.color }}
        />
      )}
      {label}
    </span>
  )
}
