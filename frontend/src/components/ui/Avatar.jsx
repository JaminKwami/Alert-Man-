import clsx from 'clsx'

const GRADIENT_MAP = {
  blue:   'linear-gradient(135deg, #4FB7FF 0%, var(--accent-blue) 100%)',
  indigo: 'linear-gradient(135deg, #7C7AEE 0%, var(--accent-indigo) 100%)',
  green:  'linear-gradient(135deg, #60E083 0%, #22A84B 100%)',
  orange: 'linear-gradient(135deg, #FFCA3A 0%, var(--accent-orange) 100%)',
  pink:   'linear-gradient(135deg, #FF6B8A 0%, var(--accent-pink) 100%)',
  teal:   'linear-gradient(135deg, #5FDEFF 0%, var(--accent-teal) 100%)',
}

const SIZE_MAP = {
  xs: { outer: 'w-6 h-6', text: 'text-[9px]' },
  sm: { outer: 'w-8 h-8', text: 'text-[12px]' },
  md: { outer: 'w-10 h-10', text: 'text-[14px]' },
  lg: { outer: 'w-13 h-13', text: 'text-[18px]' },
  xl: { outer: 'w-17 h-17', text: 'text-[22px]' },
}

function pickColor(name) {
  if (!name) return 'blue'
  const colors = ['blue', 'indigo', 'green', 'orange', 'pink', 'teal']
  return colors[name.charCodeAt(0) % colors.length]
}

export function Avatar({ name, src, size = 'md', color, className }) {
  const { outer, text } = SIZE_MAP[size] || SIZE_MAP.md
  const col = color || pickColor(name)
  const initials = name
    ? name.split(' ').filter(Boolean).map(p => p[0]).join('').slice(0, 2).toUpperCase()
    : '?'

  return (
    <div
      className={clsx(
        'rounded-full flex items-center justify-center text-white font-semibold overflow-hidden flex-shrink-0',
        outer, text, className
      )}
      style={{ background: GRADIENT_MAP[col] }}
    >
      {src ? (
        <img src={src} alt={name} className="w-full h-full object-cover" />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  )
}

export function AvatarGroup({ users = [], max = 4, size = 'sm' }) {
  const shown = users.slice(0, max)
  const extra = users.length - max

  return (
    <div className="flex">
      {shown.map((u, i) => (
        <div
          key={u.id || i}
          className="-ml-2 first:ml-0"
          style={{ zIndex: shown.length - i }}
        >
          <Avatar
            name={u.full_name || u.name}
            size={size}
            className="ring-2 ring-offset-0"
            style={{ ringColor: 'var(--bg-base)' }}
          />
        </div>
      ))}
      {extra > 0 && (
        <div
          className={clsx(
            '-ml-2 rounded-full flex items-center justify-center text-white text-[11px] font-semibold ring-2',
            SIZE_MAP[size]?.outer
          )}
          style={{ background: 'var(--border-strong)' }}
        >
          +{extra}
        </div>
      )}
    </div>
  )
}
