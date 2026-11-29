import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import SpineChip from '../ui/SpineChip.jsx'
import TypeBadge from '../ui/TypeBadge.jsx'

export default function FeaturedCarousel({ featured = [] }) {
  const [currentIndex, setCurrentIndex] = useState(0)

  // Auto-advance every 6s
  useEffect(() => {
    if (!featured || featured.length <= 1) return
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % featured.length)
    }, 6000)
    return () => clearInterval(timer)
  }, [featured])

  if (!featured || featured.length === 0) return null

  const current = featured[currentIndex]
  const readUrl = current.firstChapterNumber !== null && current.firstChapterNumber !== undefined
    ? `/series/${encodeURIComponent(current.slug)}/chapter/${current.firstChapterNumber}`
    : `/series/${encodeURIComponent(current.slug)}`

  return (
    <section aria-label="Featured Manga Spotlight" className="relative w-full my-4">
      {/* Container with print border and offset shadow */}
      <div className="relative overflow-hidden bg-[var(--surface)] border-2 border-[var(--border)] shadow-[4px_4px_0_var(--border)]">
        {/* Halftone dot pattern overlay (8% opacity) */}
        <div className="halftone-overlay pointer-events-none" />

        {/* Diagonal speed lines in the corner for manga shop flavor */}
        <div
          aria-hidden="true"
          className="absolute -right-20 -top-20 w-80 h-80 opacity-10 pointer-events-none"
          style={{
            background:
              'repeating-linear-gradient(45deg, var(--text-primary), var(--text-primary) 2px, transparent 2px, transparent 12px)',
          }}
        />

        <div className="relative z-10 p-5 sm:p-8 lg:p-10 flex flex-col md:flex-row items-center gap-6 lg:gap-12 min-h-[380px] sm:min-h-[440px]">
          {/* Left Text / Info Area */}
          <div className="flex-1 flex flex-col justify-between w-full">
            <div>
              {/* Badges line */}
              <div className="flex items-center gap-2 flex-wrap mb-3">
                <span className="px-2.5 py-0.5 bg-[var(--accent)] text-[var(--accent-contrast)] text-[var(--text-primary)] font-heading font-black text-xs uppercase tracking-wider border-2 border-[var(--border)] shadow-[1px_1px_0_var(--border)]">
                  FEATURED SPOTLIGHT
                </span>
                <TypeBadge genres={current.genres} />
                <SpineChip status={current.status} />
              </div>

              {/* Title */}
              <h2 className="font-heading font-extrabold text-2xl sm:text-4xl lg:text-5xl text-[var(--text-primary)] leading-tight tracking-tight mt-1 mb-3">
                <Link
                  to={`/series/${encodeURIComponent(current.slug)}`}
                  className="hover:text-[var(--accent)] transition-colors"
                >
                  {current.title}
                </Link>
              </h2>

              {/* Description */}
              <p className="font-sans text-sm sm:text-base text-[var(--text-muted)] line-clamp-3 sm:line-clamp-4 max-w-2xl leading-relaxed mb-4">
                {current.description || 'No summary available.'}
              </p>

              {/* Genre tags */}
              {current.genres && current.genres.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-6">
                  {current.genres.slice(0, 4).map((g) => (
                    <span
                      key={g}
                      className="px-2 py-0.5 bg-[var(--bg)] text-[var(--text-muted)] text-xs font-mono border border-[var(--border)]"
                    >
                      #{g}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Actions & Carousel Indicators */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link to={readUrl} className="btn-ink-primary">
                START READING
                <span className="font-mono">→</span>
              </Link>

              <Link
                to={`/series/${encodeURIComponent(current.slug)}`}
                className="btn-ink-secondary"
              >
                VIEW DOSSIER
              </Link>

              {/* Follower badge */}
              {current.followerCount > 0 && (
                <span className="font-mono text-xs text-[var(--text-muted)] ml-auto hidden sm:inline-flex items-center gap-1.5">
                  <span className="text-[var(--text-muted)]">★</span> {current.followerCount.toLocaleString()} readers
                </span>
              )}
            </div>
          </div>

          {/* Right Cover Preview Area */}
          <div className="shrink-0 w-44 sm:w-56 lg:w-64">
            <Link
              to={`/series/${encodeURIComponent(current.slug)}`}
              className="group block relative aspect-[2/3] w-full border-2 border-[var(--border)] shadow-[2px_2px_0_var(--border)] overflow-hidden bg-[var(--bg)] transition-transform duration-200 group-hover:rotate-[-2deg]"
            >
              {current.coverImageUrl ? (
                <img
                  src={current.coverImageUrl}
                  alt={current.title}
                  width={260}
                  height={390}
                  loading="eager"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[var(--bg)] text-[var(--text-muted)] font-mono text-xs p-4 text-center">
                  NO COVER
                </div>
              )}
            </Link>
          </div>
        </div>

        {/* Carousel Bottom Control Bar */}
        {featured.length > 1 && (
          <div className="border-t-2 border-[var(--border)] bg-[var(--bg)] px-4 py-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              {featured.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-2 transition-all border border-[var(--border)] ${
                    idx === currentIndex
                      ? 'w-8 bg-[var(--accent)] text-[var(--accent-contrast)]'
                      : 'w-3 bg-[var(--surface)] hover:bg-[var(--text-muted)]'
                  }`}
                  aria-label={`Go to slide ${idx + 1}: ${item.title}`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((prev) => (prev - 1 + featured.length) % featured.length)
                }
                className="w-7 h-7 flex items-center justify-center bg-[var(--surface)] hover:bg-[var(--accent)] text-[var(--text-primary)] border border-[var(--border)] font-mono font-bold text-xs"
                aria-label="Previous slide"
              >
                ◀
              </button>
              <button
                type="button"
                onClick={() => setCurrentIndex((prev) => (prev + 1) % featured.length)}
                className="w-7 h-7 flex items-center justify-center bg-[var(--surface)] hover:bg-[var(--accent)] text-[var(--text-primary)] border border-[var(--border)] font-mono font-bold text-xs"
                aria-label="Next slide"
              >
                ▶
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

