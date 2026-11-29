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
    'inline-flex items-center justify-center font-heading font-bold uppercase tracking-wider transition-all select-none focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-50 disabled:cursor-not-allowed touch-target'

  const variants = {
    primary:
      'bg-[var(--accent)] text-[var(--accent-contrast)] text-[var(--text-primary)] border-2 border-[var(--border)] shadow-[2px_2px_0_var(--border)] hover:opacity-90 hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[2px_2px_0_var(--border)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--border)]',
    secondary:
      'bg-[var(--surface)] text-[var(--text-primary)] border-2 border-[var(--border)] shadow-[2px_2px_0_var(--border)] hover:bg-[var(--surface)] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[2px_2px_0_var(--border)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--border)]',
    outline:
      'bg-transparent text-[var(--text-primary)] border-2 border-[var(--border)] hover:border-[var(--accent)] hover:text-[var(--accent)]',
    ghost:
      'bg-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface)]',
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

