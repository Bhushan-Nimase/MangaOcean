import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { LANG } from './TitleCard.jsx'
import { ChevronIcon } from './Icons.jsx'

const INTERVAL_MS = 3000 // time per title; change here to slow it down

/**
 * One trending title at a time. Advances every INTERVAL_MS, pauses on hover or focus,
 * and the arrows and dots jump to a title directly.
 */
export default function TrendingHero({ items }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const count = items.length

  // if the list changes, start again from the first title
  useEffect(() => {
    setIndex(0)
  }, [count])

  useEffect(() => {
    if (count < 2 || paused) return
    const id = setInterval(() => setIndex((i) => (i + 1) % count), INTERVAL_MS)
    return () => clearInterval(id)
  }, [count, paused])

  if (count === 0) return null
  const t = items[index]
  const go = (delta) => setIndex((i) => (i + delta + count) % count)

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Trending today"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="relative isolate overflow-hidden rounded-xl border border-line bg-card"
    >
      {/* blurred backdrop from the current cover */}
      <AnimatePresence initial={false}>
        {t.cover && (
          <motion.img
            key={`bg-${t.id}`}
            src={`${t.cover}?size=512`}
            alt=""
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.22 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0 -z-10 h-full w-full scale-125 object-cover blur-2xl"
          />
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={t.id}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.3 }}
          className="flex items-center gap-4 p-4 pb-12 sm:gap-8 sm:p-8 sm:pb-14"
        >
          <Link to={`/title/${t.id}`} className="aspect-[2/3] w-28 shrink-0 overflow-hidden rounded-md border border-line bg-sunk shadow-sm sm:w-40 lg:w-48">
            {t.cover ? (
              <img src={`${t.cover}?size=512`} alt={t.title} className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full items-center justify-center p-2 text-center text-sm text-mute">{t.title}</span>
            )}
          </Link>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-wide text-accent">
              #{index + 1} trending today
            </p>
            <h2 className="mt-1 line-clamp-2 text-2xl font-extrabold leading-tight sm:text-3xl lg:text-4xl">
              <Link to={`/title/${t.id}`} className="hover:text-accent">
                {t.title}
              </Link>
            </h2>
            <p className="mt-2 text-sm text-mute">
              {[LANG[t.origin], t.status, t.year].filter(Boolean).join(' · ')}
            </p>
            <Link to={`/title/${t.id}`} className="btn mt-4 inline-flex">
              Open title
            </Link>
          </div>
        </motion.div>
      </AnimatePresence>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous trending title"
            className="absolute left-2 top-1/2 hidden -translate-y-1/2 rounded-full border border-line bg-card p-2 shadow-md sm:flex"
          >
            <ChevronIcon dir="left" width={18} height={18} />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next trending title"
            className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-full border border-line bg-card p-2 shadow-md sm:flex"
          >
            <ChevronIcon width={18} height={18} />
          </button>

          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1.5">
            {items.map((it, i) => (
              <button
                key={it.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show ${it.title}`}
                aria-current={i === index}
                className={`h-1.5 rounded-full transition-all ${
                  i === index ? 'w-6 bg-accent' : 'w-1.5 bg-mute/50 hover:bg-mute'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  )
}
