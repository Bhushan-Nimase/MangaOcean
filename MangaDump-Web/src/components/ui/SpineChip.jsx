export default function SpineChip({ status, className = '' }) {
  const norm = String(status || '').toLowerCase()

  let colorClasses = 'bg-[var(--surface)] text-[var(--text-primary)] border-[var(--border)]'
  let dotColor = 'bg-[var(--surface)]'
  let label = status || 'Ongoing'

  if (norm === 'ongoing' || norm === '0') {
    colorClasses = 'bg-[var(--surface)] text-[var(--text-primary)] border-[var(--border)]'
    dotColor = 'bg-[var(--surface)]'
    label = 'ONGOING'
  } else if (norm === 'completed' || norm === '1') {
    colorClasses = 'bg-[var(--surface)] text-[var(--text-primary)] border-[var(--border)]'
    dotColor = 'bg-[var(--text-primary)]'
    label = 'COMPLETED'
  } else if (norm === 'hiatus' || norm === '2') {
    colorClasses = 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)]'
    dotColor = 'bg-[var(--surface)]'
    label = 'HIATUS'
  } else if (norm === 'cancelled' || norm === '3') {
    colorClasses = 'bg-[var(--surface)] text-[var(--accent)] border-[var(--border)]'
    dotColor = 'bg-[var(--accent)] text-[var(--accent-contrast)]'
    label = 'CANCELLED'
  }

  return (
    <span
      className={`spine-chip ${colorClasses} ${className}`}
      title={`Status: ${label}`}
    >
      <span className={`w-1.5 h-1.5 rounded-none shrink-0 ${dotColor}`} />
      <span>{label}</span>
    </span>
  )
}

