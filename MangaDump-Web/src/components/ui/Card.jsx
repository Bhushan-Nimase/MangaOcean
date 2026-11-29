import { useState } from 'react'
import { Link } from 'react-router-dom'
import { timeAgo } from '../../lib/format.js'
import SpineChip from './SpineChip.jsx'
import TypeBadge from './TypeBadge.jsx'

export default function Card({ manga, priority = false }) {
  const [imgLoaded, setImgLoaded] = useState(false)
  const [imgError, setImgError] = useState(false)

  if (!manga) return null

  const {
    title,
    slug,
    coverImageUrl,
    status,
    genres = [],
    latestChapterNumber,
    latestChapterAt,
  } = manga

  const relativeTime = latestChapterAt ? timeAgo(latestChapterAt) : null

  return (
    <article className="group flex flex-col h-full w-full select-none">
      <Link
        to={`/series/${encodeURIComponent(slug)}`}
        className="print-card-interactive flex flex-col h-full overflow-hidden focus:outline-none focus:ring-2 focus:ring-[var(--accent)] min-h-[44px]"
        aria-label={`Read ${title}`}
      >
        {/* Cover Container (2:3 aspect ratio) */}
        <div className="relative aspect-[2/3] w-full overflow-hidden bg-[var(--bg)] border-b-2 border-[var(--border)]">
          <div className="halftone-overlay z-10 pointer-events-none" />

          {/* Type Badge */}
          <div className="absolute top-2 left-2 z-20 flex flex-wrap gap-1">
            <TypeBadge genres={genres} />
          </div>

          {/* Status Chip */}
          <div className="absolute top-2 right-2 z-20">
            <SpineChip status={status} />
          </div>

          {/* Cover image */}
          {coverImageUrl && !imgError ? (
            <img
              src={coverImageUrl}
              alt={title}
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
              width={300}
              height={450}
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgError(true)}
              className={`w-full h-full object-cover transition-opacity duration-200 ${
                imgLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[var(--surface)]">
              <span className="font-heading font-extrabold text-2xl text-[var(--text-muted)]/30 uppercase tracking-widest">
                INK
              </span>
              <span className="font-mono text-xs text-[var(--text-muted)] mt-2 line-clamp-2">
                {title}
              </span>
            </div>
          )}

          {/* Fallback skeleton */}
          {!imgLoaded && !imgError && (
            <div className="absolute inset-0 print-skeleton z-0" />
          )}

          {/* Latest chapter bar */}
          {latestChapterNumber !== null && latestChapterNumber !== undefined && (
            <div className="absolute bottom-2 left-2 right-2 z-20 flex items-center justify-between">
              <span className="inline-flex items-center px-2 py-0.5 bg-black/90 text-[var(--text-primary)] font-mono text-[11px] font-semibold border border-[var(--accent)]/40 shadow-[1px_1px_0_var(--border)]">
                CH. {latestChapterNumber}
              </span>
              {relativeTime && (
                <span className="inline-flex items-center px-1.5 py-0.5 bg-black/90 text-[var(--text-muted)] font-mono text-[10px] font-medium border border-[var(--border)] shadow-[1px_1px_0_var(--border)]">
                  {relativeTime}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Info footer */}
        <div className="p-2.5 sm:p-3 flex flex-col justify-between flex-1 bg-[var(--surface)]">
          <div>
            <h3 className="font-heading font-bold text-xs sm:text-sm md:text-base text-[var(--text-primary)] leading-snug line-clamp-2 group-hover:text-[var(--accent)] transition-colors">
              {title}
            </h3>
            {genres && genres.length > 0 && (
              <p className="mt-1 text-[11px] sm:text-xs text-[var(--text-muted)] font-mono truncate">
                {genres.slice(0, 2).join(' • ')}
              </p>
            )}
          </div>
        </div>
      </Link>
    </article>
  )
}

