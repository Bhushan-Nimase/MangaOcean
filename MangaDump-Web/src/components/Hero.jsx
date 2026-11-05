import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { compactNumber } from '../lib/format.js'
import { BookmarkIcon, ChevronIcon, HeartIcon, PlayIcon } from './Icons.jsx'
import StatusBadge from './StatusBadge.jsx'

// Big banner carousel for the most followed titles. Auto-advances, pauses on hover.
export default function Hero({ items }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (items.length < 2 || paused) return
    const t = setInterval(() => setIndex((i) => (i + 1) % items.length), 7000)
    return () => clearInterval(t)
  }, [items.length, paused])

  if (items.length === 0) return null
  const m = items[index % items.length]

  const go = (delta) => setIndex((i) => (i + delta + items.length) % items.length)
  const readTo = m.firstChapterNumber != null ? `/manga/${m.slug}/chapter/${m.firstChapterNumber}` : `/manga/${m.slug}`

  return (
    <section
      className="relative isolate overflow-hidden rounded-3xl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Featured manga"
      style={{ minHeight: '20rem' }}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={m.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          className="relative"
        >
          {/* Full background image */}
          {m.coverImageUrl && (
            <img
              src={m.coverImageUrl}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 -z-10 h-full w-full scale-110 object-cover"
            />
          )}
          {/* Overlay gradient */}
          <div
            className="absolute inset-0 -z-10"
            aria-hidden="true"
            style={{
              background: 'linear-gradient(135deg, rgba(15,17,23,0.92) 0%, rgba(15,17,23,0.75) 50%, rgba(15,17,23,0.55) 100%)',
            }}
          />
          {/* Accent glow */}
          <div
            className="absolute -bottom-20 -left-20 -z-10 h-60 w-60 rounded-full opacity-30 blur-3xl"
            aria-hidden="true"
            style={{ background: 'var(--gradient-start)' }}
          />

          <div className="flex items-end gap-5 px-5 pb-16 pt-8 sm:items-center sm:gap-8 sm:px-10 sm:pb-20 sm:pt-12 lg:px-14 lg:py-16">
            {/* Cover art */}
            <Link to={`/manga/${m.slug}`} className="w-28 shrink-0 sm:w-40 lg:w-52">
              <div className="aspect-[2/3] overflow-hidden rounded-2xl border-2 border-white/10 shadow-2xl transition hover:border-white/25">
                {m.coverImageUrl ? (
                  <img src={m.coverImageUrl} alt={m.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center bg-bg-tertiary p-2 text-center font-display text-sm text-text-muted">
                    No cover
                  </div>
                )}
              </div>
            </Link>

            {/* Info */}
            <div className="min-w-0 flex-1 text-white">
              <div className="mb-2 flex flex-wrap gap-1.5">
                {m.genres.slice(0, 3).map((g) => (
                  <span key={g} className="rounded-lg bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/80 backdrop-blur-sm">
                    {g}
                  </span>
                ))}
              </div>

              <h2 className="line-clamp-2 font-display text-2xl font-bold leading-tight sm:text-4xl lg:text-5xl">
                <Link to={`/manga/${m.slug}`} className="hover:text-white/80 transition">
                  {m.title}
                </Link>
              </h2>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/70">
                <StatusBadge status={m.status} />
                <span className="inline-flex items-center gap-1">
                  <BookmarkIcon width={14} height={14} filled /> {compactNumber(m.followerCount)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <HeartIcon width={14} height={14} filled /> {compactNumber(m.likeCount)}
                </span>
              </div>

              {m.description && (
                <p className="mt-3 line-clamp-2 max-w-2xl text-sm leading-relaxed text-white/65 sm:line-clamp-3">
                  {m.description}
                </p>
              )}

              <div className="mt-5 flex flex-wrap gap-3 sm:mt-6">
                <Link to={readTo} className="btn-gradient !rounded-xl !px-6 !py-3">
                  <PlayIcon width={14} height={14} />
                  Read now
                </Link>
                <Link to={`/manga/${m.slug}`} className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/15">
                  Details
                </Link>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Navigation arrows + dots */}
      {items.length > 1 && (
        <>
          <div className="absolute bottom-4 right-4 flex items-center gap-2 sm:bottom-6 sm:right-8">
            <button
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/20"
              onClick={() => go(-1)}
              aria-label="Previous featured"
            >
              <ChevronIcon dir="left" width={16} height={16} />
            </button>
            <button
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/20"
              onClick={() => go(1)}
              aria-label="Next featured"
            >
              <ChevronIcon width={16} height={16} />
            </button>
          </div>
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2 sm:bottom-6">
            {items.map((it, i) => (
              <button
                key={it.id}
                onClick={() => setIndex(i)}
                aria-label={`Show ${it.title}`}
                className={`h-1.5 rounded-full transition-all ${
                  i === index ? 'w-8 bg-white' : 'w-2 bg-white/30 hover:bg-white/50'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  )
}
