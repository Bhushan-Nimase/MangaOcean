import { Link } from 'react-router-dom'
import { timeAgo } from '../../lib/format.js'

export default function MarqueeTicker({ items = [] }) {
  if (!items || items.length === 0) return null

  // Duplicate items array so the ticker loops seamlessly
  const tickerItems = [...items.slice(0, 10), ...items.slice(0, 10)]

  return (
    <div className="relative w-full overflow-hidden bg-[var(--surface)] border-y-2 border-[var(--border)] py-2 my-4 select-none">
      {/* Visual speed-line hatch on edges for print feel */}
      <div className="flex items-center">
        {/* Fixed label on desktop */}
        <div className="shrink-0 z-20 px-3 py-1 bg-[var(--accent)] text-[var(--accent-contrast)] text-[var(--text-primary)] font-heading font-black text-xs uppercase tracking-wider border-r-2 border-[var(--border)] shadow-[1px_0_0_var(--border)] flex items-center gap-1.5">
          <span className="w-2 h-2 bg-[var(--text-primary)] animate-pulse" />
          <span>LATEST DISPATCH</span>
        </div>

        {/* Marquee track */}
        <div className="overflow-hidden flex-1 relative">
          <div className="animate-marquee whitespace-nowrap flex items-center gap-8 pl-4">
            {tickerItems.map((item, idx) => {
              const rel = item.latestChapterAt ? timeAgo(item.latestChapterAt) : null
              return (
                <Link
                  key={`${item.id}-${idx}`}
                  to={`/series/${encodeURIComponent(item.slug)}`}
                  className="inline-flex items-center gap-2 text-xs font-mono text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors focus:outline-none"
                >
                  <span className="font-heading font-bold text-sm text-[var(--text-primary)]">
                    {item.title}
                  </span>
                  {item.latestChapterNumber !== null && (
                    <span className="px-1.5 py-0.5 bg-[var(--bg)] text-[var(--text-primary)] font-bold border border-[var(--border)] text-[10px]">
                      CH. {item.latestChapterNumber}
                    </span>
                  )}
                  {rel && <span className="text-[var(--text-muted)] text-[10px]">({rel})</span>}
                  <span className="text-[var(--accent)] font-black mx-2 select-none">///</span>
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

