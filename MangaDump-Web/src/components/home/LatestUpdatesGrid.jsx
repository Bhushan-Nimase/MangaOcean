import MangaCard from '../ui/MangaCard.jsx'
import SkeletonCard from '../ui/SkeletonCard.jsx'

export default function LatestUpdatesGrid({ items = [], isLoading = false }) {
  return (
    <section aria-labelledby="latest-updates-heading" className="w-full my-6">
      {/* Section Header */}
      <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-[var(--border)]">
        <div className="flex items-center gap-2.5">
          <span className="w-3 h-3 bg-[var(--accent)] text-[var(--accent-contrast)] border border-[var(--border)] shadow-[1px_1px_0_var(--border)]" />
          <h2
            id="latest-updates-heading"
            className="font-heading font-black text-xl sm:text-2xl uppercase tracking-tight text-[var(--text-primary)]"
          >
            LATEST RELEASES
          </h2>
          <span className="ml-2 font-mono text-xs text-[var(--text-muted)] uppercase tracking-wider hidden sm:inline-block">
            / FRESH FROM THE PRESS
          </span>
        </div>
      </div>

      {/* Responsive Grid: Mobile 2-col, Tablet 3-col, Desktop 5-6 col */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-5">
        {isLoading ? (
          <SkeletonCard count={12} />
        ) : items && items.length > 0 ? (
          items.map((manga) => (
            <MangaCard key={manga.id} manga={manga} />
          ))
        ) : (
          <div className="col-span-full py-16 text-center border-2 border-dashed border-[var(--border)] bg-[var(--surface)] p-8">
            <p className="font-heading font-bold text-lg text-[var(--text-primary)]">
              NO TITLES DISPATCHED YET
            </p>
            <p className="font-sans text-sm text-[var(--text-muted)] mt-1">
              Check back soon for latest serialized manga chapters.
            </p>
          </div>
        )}
      </div>
    </section>
  )
}

