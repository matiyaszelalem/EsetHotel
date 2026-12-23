export function LogoMark({
  variant = 'onLight',
  className = 'h-7 w-7',
}: {
  variant?: 'onDark' | 'onLight'
  className?: string
}) {
  const primaryBar = variant === 'onDark' ? '#FFFFFF' : '#2A2520'

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M8.5 2.5H23.5L29.5 8.5V23.5L23.5 29.5H8.5L2.5 23.5V8.5L8.5 2.5Z"
        stroke="#B1843E"
        strokeWidth="1.75"
      />
      <rect x="10" y="8.75" width="2.75" height="14.5" rx="0.75" fill={primaryBar} />
      <rect x="10" y="8.75" width="12.25" height="2.6" rx="0.75" fill={primaryBar} />
      <rect x="10" y="14.7" width="9.5" height="2.6" rx="0.75" fill="#B1843E" />
      <rect x="10" y="20.65" width="12.25" height="2.6" rx="0.75" fill={primaryBar} />
    </svg>
  )
}

export function Logo({
  variant = 'onLight',
  size = 'default',
  showMark = true,
}: {
  variant?: 'onDark' | 'onLight'
  size?: 'sm' | 'default' | 'lg'
  showMark?: boolean
}) {
  const markSize =
    size === 'sm' ? 'h-6 w-6' : size === 'lg' ? 'h-9 w-9' : 'h-7 w-7'
  const textSize =
    size === 'sm'
      ? 'text-base tracking-tight'
      : size === 'lg'
        ? 'text-2xl tracking-tight'
        : 'text-xl tracking-tight'

  return (
    <span className="inline-flex items-center gap-2.5">
      {showMark && <LogoMark variant={variant} className={`${markSize} shrink-0`} />}
      <span className={`font-display font-bold leading-none ${textSize}`}>
        <span className={variant === 'onLight' ? 'text-foreground' : 'text-white'}>
          Eset
        </span>
        <span className="text-primary"> Hotel</span>
      </span>
    </span>
  )
}
