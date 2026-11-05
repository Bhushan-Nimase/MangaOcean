export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  type = 'button',
  onClick,
  ...props
}) {
  const baseClasses =
    'inline-flex items-center justify-center font-heading font-bold uppercase tracking-wider transition-all select-none focus:outline-none focus:ring-2 focus:ring-[#E8452C] disabled:opacity-50 disabled:cursor-not-allowed touch-target'

  const variants = {
    primary:
      'bg-[#E8452C] text-[#F2EDE4] border-2 border-black shadow-[3px_3px_0_#000] hover:bg-[#f1523a] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#000]',
    secondary:
      'bg-[#171921] text-[#F2EDE4] border-2 border-black shadow-[3px_3px_0_#000] hover:bg-[#1E2230] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#000]',
    outline:
      'bg-transparent text-[#F2EDE4] border-2 border-[#1E2230] hover:border-[#E8452C] hover:text-[#E8452C]',
    ghost:
      'bg-transparent text-[#8A8F9C] hover:text-[#F2EDE4] hover:bg-[#171921]',
  }

  const sizes = {
    sm: 'text-xs px-2.5 py-1.5 min-h-[44px] min-w-[44px]',
    md: 'text-xs sm:text-sm px-4 py-2 min-h-[44px]',
    lg: 'text-sm sm:text-base px-6 py-3 min-h-[48px]',
  }

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`${baseClasses} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

