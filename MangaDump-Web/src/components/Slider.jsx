import { Children, useEffect, useRef, useState } from 'react'
import { ChevronIcon } from './Icons.jsx'

/**
 * Horizontal row of cards. Swipe on phones and tablets; arrows appear on desktop.
 * Each child gets the same fixed width so the row lines up.
 */
export default function Slider({ children, label }) {
  const ref = useRef(null)
  const [edges, setEdges] = useState({ start: true, end: false })

  const sync = () => {
    const el = ref.current
    if (!el) return
    const start = el.scrollLeft <= 4
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4
    setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }))
  }

  // re-check when the cards change or the window resizes
  useEffect(() => {
    sync()
    window.addEventListener('resize', sync)
    return () => window.removeEventListener('resize', sync)
  }, [children])

  const scrollBy = (dir) => {
    const el = ref.current
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' })
  }

  return (
    <div className="relative">
      <div
        ref={ref}
        onScroll={sync}
        role="list"
        aria-label={label}
        className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-2 sm:gap-4"
      >
        {Children.map(children, (child) => (
          <div role="listitem" className="w-36 shrink-0 snap-start sm:w-40 lg:w-44">
            {child}
          </div>
        ))}
      </div>

      {!edges.start && (
        <button
          type="button"
          onClick={() => scrollBy(-1)}
          aria-label="Scroll left"
          className="absolute left-1 top-[35%] z-10 hidden rounded-full border border-line bg-card p-2 shadow-md md:flex"
        >
          <ChevronIcon dir="left" width={18} height={18} />
        </button>
      )}
      {!edges.end && (
        <button
          type="button"
          onClick={() => scrollBy(1)}
          aria-label="Scroll right"
          className="absolute right-1 top-[35%] z-10 hidden rounded-full border border-line bg-card p-2 shadow-md md:flex"
        >
          <ChevronIcon width={18} height={18} />
        </button>
      )}
    </div>
  )
}
