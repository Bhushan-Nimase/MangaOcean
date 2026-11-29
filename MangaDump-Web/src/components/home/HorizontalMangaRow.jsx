import { useRef } from 'react'
import Card from '../ui/Card.jsx'
import SkeletonCard from '../ui/SkeletonCard.jsx'

export default function HorizontalMangaRow({
  title,
  subtitle,
  items = [],
  isLoading = false,
  badge = 'ROW',
  badgeColor = 'bg-[var(--accent)] text-[var(--accent-contrast)]',
}) {
  const scrollRef = useRef(null)

  const scrollLeft = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: -400, behavior: 'smooth' })
    }
  }

  const scrollRight = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: 400, behavior: 'smooth' })
    }
  }

  return (
    <section className="w-full my-6 select-none">
      {/* Row Header */}
      <div className="flex items-center justify-between pb-2 mb-3 border-b-2 border-[var(--border)]">
        <div className="flex items-center gap-2.5">
          <span className={`w-3 h-3 ${badgeColor} border border-[var(--border)] shadow-[1px_1px_0_var(--border)]`} />
          <h2 className="font-heading font-black text-lg sm:text-xl uppercase tracking-tight text-[var(--text-primary)]">
            {title}
          </h2>
          {subtitle && (
            <span className="font-mono text-xs text-[var(--text-muted)] uppercase tracking-wider hidden sm:inline-block">
              / {subtitle}
            </span>
          )}
        </div>

        {/* Desktop Left / Right Scroll Buttons */}
        <div className="hidden sm:flex items-center gap-1.5">
          <button
            type="button"
            onClick={scrollLeft}
            className="w-8 h-8 flex items-center justify-center bg-[var(--surface)] hover:bg-[var(--accent)] text-[var(--text-primary)] border-2 border-[var(--border)] shadow-[1px_1px_0_var(--border)] font-mono font-bold text-xs active:translate-y-0.5 transition-colors touch-target"
            aria-label={`Scroll ${title} left`}
          >
            ◀
          </button>
          <button
            type="button"
            onClick={scrollRight}
            className="w-8 h-8 flex items-center justify-center bg-[var(--surface)] hover:bg-[var(--accent)] text-[var(--text-primary)] border-2 border-[var(--border)] shadow-[1px_1px_0_var(--border)] font-mono font-bold text-xs active:translate-y-0.5 transition-colors touch-target"
            aria-label={`Scroll ${title} right`}
          >
            ▶
          </button>
        </div>
      </div>

      {/* Horizontal Scroll Track */}
      <div
        ref={scrollRef}
        className="flex gap-3 sm:gap-4 overflow-x-auto pb-4 pt-1 px-1 overscroll-x-contain -webkit-overflow-scrolling-touch scrollbar-none"
        style={{ scrollSnapType: 'x mandatory' }}
      >
        {isLoading ? (
          <div className="flex gap-4">
            <div className="w-36 sm:w-44 shrink-0">
              <SkeletonCard count={1} />
            </div>
            <div className="w-36 sm:w-44 shrink-0">
              <SkeletonCard count={1} />
            </div>
            <div className="w-36 sm:w-44 shrink-0">
              <SkeletonCard count={1} />
            </div>
            <div className="w-36 sm:w-44 shrink-0">
              <SkeletonCard count={1} />
            </div>
          </div>
        ) : items && items.length > 0 ? (
          items.map((manga) => (
            <div
              key={manga.id}
              className="w-36 sm:w-44 md:w-48 lg:w-52 shrink-0"
              style={{ scrollSnapAlign: 'start' }}
            >
              <Card manga={manga} />
            </div>
          ))
        ) : (
          <div className="w-full py-8 text-center bg-[var(--surface)] border border-[var(--border)] p-4">
            <p className="font-mono text-xs text-[var(--text-muted)]">No titles cataloged in this dispatch yet.</p>
          </div>
        )}
      </div>
    </section>
  )
}

