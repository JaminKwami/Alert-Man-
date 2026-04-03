import clsx from 'clsx'

export default function Spinner({ size = 'md', className }) {
  const sizeMap = { sm: 'w-4 h-4', md: 'w-5 h-5', lg: 'w-8 h-8' }
  return (
    <span className={clsx('lux-spinner inline-block', sizeMap[size], className)} />
  )
}
