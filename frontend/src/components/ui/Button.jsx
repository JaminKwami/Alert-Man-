import clsx from 'clsx'

export default function Button({
  variant = 'primary',
  size = 'md',
  children,
  className,
  loading,
  icon,
  ...props
}) {
  const sizeClass = { sm: 'lux-btn-sm', md: 'lux-btn-md', lg: 'lux-btn-lg' }[size]
  const variantClass = {
    primary: 'lux-btn-primary',
    secondary: 'lux-btn-secondary',
    tinted: 'lux-btn-tinted',
    ghost: 'lux-btn-ghost',
    danger: 'lux-btn-danger',
    indigo: 'lux-btn-indigo',
  }[variant] || 'lux-btn-primary'

  return (
    <button
      className={clsx('lux-btn', sizeClass, variantClass, className)}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? (
        <span className="lux-spinner w-4 h-4" />
      ) : icon ? (
        icon
      ) : null}
      {children}
    </button>
  )
}
