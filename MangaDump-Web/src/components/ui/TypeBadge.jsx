import { getMangaType } from '../../lib/format.js'

export default function TypeBadge({ type, genres = [], isAdult = false, className = '' }) {
  const resolvedType = type || getMangaType(genres)

  let badgeStyle = 'bg-[var(--surface)] text-[var(--text-primary)] border-[var(--border)]'
  if (resolvedType === 'MANHWA') {
    badgeStyle = 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)]'
  } else if (resolvedType === 'MANHUA') {
    badgeStyle = 'bg-[var(--surface)] text-[var(--text-primary)] border-[var(--border)]'
  } else {
    badgeStyle = 'bg-[var(--accent)] text-[var(--accent-contrast)] text-[var(--text-primary)] border-[var(--border)]'
  }

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <span className={`type-badge ${badgeStyle}`}>
        {resolvedType}
      </span>
      {isAdult && (
        <span className="type-badge bg-[var(--surface)] text-[var(--text-primary)] border-[var(--border)]">
          18+
        </span>
      )}
    </div>
  )
}

