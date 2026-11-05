import { formatDistanceToNowStrict } from 'date-fns'

// The API sends UTC times without a "Z" suffix. Add "Z" if missing so it parses as UTC.
export function parseUtc(value) {
  if (!value) return null
  if (value instanceof Date) return value
  const hasZone = /[zZ]$|[+-]\d\d:?\d\d$/.test(value)
  return new Date(hasZone ? value : `${value}Z`)
}

// Relative time using date-fns: "2h ago", "5m ago", "3d ago"
export function timeAgo(value) {
  const date = parseUtc(value)
  if (!date || Number.isNaN(date.getTime())) return ''

  try {
    const formatted = formatDistanceToNowStrict(date, { addSuffix: true })
    // Compact format like "2h ago" or "5m ago"
    return formatted
      .replace(' seconds', 's')
      .replace(' second', 's')
      .replace(' minutes', 'm')
      .replace(' minute', 'm')
      .replace(' hours', 'h')
      .replace(' hour', 'h')
      .replace(' days', 'd')
      .replace(' day', 'd')
      .replace(' months', 'mo')
      .replace(' month', 'mo')
      .replace(' years', 'y')
      .replace(' year', 'y')
  } catch {
    return ''
  }
}

export const shortDate = (value) => {
  const date = parseUtc(value)
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
    : ''
}

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
export const compactNumber = (n) => compact.format(n ?? 0)

// Helper to determine type badge (MANGA, MANHWA, MANHUA) based on genres or title
export function getMangaType(genres = []) {
  const normalized = (genres || []).map((g) => (typeof g === 'string' ? g : g.name || g.slug || '').toLowerCase())
  if (normalized.includes('manhwa')) return 'MANHWA'
  if (normalized.includes('manhua')) return 'MANHUA'
  return 'MANGA'
}
