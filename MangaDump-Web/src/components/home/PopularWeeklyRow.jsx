import { Link } from 'react-router-dom'
import { compactNumber } from '../../lib/format.js'
import SpineChip from '../ui/SpineChip.jsx'

export default function PopularWeeklyRow({ items = [] }) {
  if (!items || items.length === 0) return null

  return (
    <section aria-labelledby="popular-heading" className="w-full my-8">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-black">
        <div className="flex items-center gap-2.5">
          <span className="w-3 h-3 bg-[#E8B44A] border border-black shadow-[1px_1px_0_#000]" />
          <h2
            id="popular-heading"
            className="font-heading font-black text-xl sm:text-2xl uppercase tracking-tight text-[#F2EDE4]"
          >
            POPULAR THIS WEEK
          </h2>
          <span className="ml-2 font-mono text-xs text-[#8A8F9C] uppercase tracking-wider hidden sm:inline-block">
            / READER RANKINGS
          </span>
        </div>
      </div>

      {/* Grid of Ranked Items */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
        {items.slice(0, 8).map((manga, idx) => {
          const rank = String(idx + 1).padStart(2, '0')
          const isTop3 = idx < 3

          return (
            <Link
              key={manga.id}
              to={`/series/${encodeURIComponent(manga.slug)}`}
              className="group flex items-center gap-3 p-2.5 bg-[#171921] border-2 border-black shadow-[3px_3px_0_#000] hover:border-[#E8452C] hover:translate-x-0.5 hover:-translate-y-0.5 transition-all"
            >
              {/* Rank indicator */}
              <div
                className={`w-9 h-9 shrink-0 flex items-center justify-center font-heading font-black text-sm border-2 border-black shadow-[2px_2px_0_#000] ${
                  isTop3
                    ? 'bg-[#E8B44A] text-[#0E0F13]'
                    : 'bg-[#0E0F13] text-[#8A8F9C]'
                }`}
              >
                {rank}
              </div>

              {/* Cover preview (2:3 aspect) */}
              <div className="relative w-12 h-18 shrink-0 overflow-hidden bg-[#0E0F13] border border-black">
                {manga.coverImageUrl ? (
                  <img
                    src={manga.coverImageUrl}
                    alt={manga.title}
                    width={48}
                    height={72}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#0E0F13] text-[#8A8F9C] font-mono text-[9px]">
                    INK
                  </div>
                )}
              </div>

              {/* Title & metadata */}
              <div className="flex-1 min-w-0">
                <h3 className="font-heading font-bold text-sm text-[#F2EDE4] truncate group-hover:text-[#E8452C] transition-colors">
                  {manga.title}
                </h3>
                <div className="flex items-center gap-2 mt-1">
                  <SpineChip status={manga.status} className="scale-90 origin-left" />
                  {manga.followerCount > 0 && (
                    <span className="font-mono text-[11px] text-[#8A8F9C] flex items-center gap-1">
                      <span className="text-[#E8B44A]">★</span> {compactNumber(manga.followerCount)}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

