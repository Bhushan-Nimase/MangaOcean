import { Link } from 'react-router-dom'
import { timeAgo } from '../../lib/format.js'

export default function MarqueeTicker({ items = [] }) {
  if (!items || items.length === 0) return null

  // Duplicate items array so the ticker loops seamlessly
  const tickerItems = [...items.slice(0, 10), ...items.slice(0, 10)]

  return (
    <div className="relative w-full overflow-hidden bg-[#171921] border-y-2 border-black py-2 my-4 select-none">
      {/* Visual speed-line hatch on edges for print feel */}
      <div className="flex items-center">
        {/* Fixed label on desktop */}
        <div className="shrink-0 z-20 px-3 py-1 bg-[#E8452C] text-[#F2EDE4] font-heading font-black text-xs uppercase tracking-wider border-r-2 border-black shadow-[2px_0_0_#000] flex items-center gap-1.5">
          <span className="w-2 h-2 bg-[#F2EDE4] animate-pulse" />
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
                  className="inline-flex items-center gap-2 text-xs font-mono text-[#F2EDE4] hover:text-[#E8452C] transition-colors focus:outline-none"
                >
                  <span className="font-heading font-bold text-sm text-[#F2EDE4]">
                    {item.title}
                  </span>
                  {item.latestChapterNumber !== null && (
                    <span className="px-1.5 py-0.5 bg-[#0E0F13] text-[#3FB27F] font-bold border border-black text-[10px]">
                      CH. {item.latestChapterNumber}
                    </span>
                  )}
                  {rel && <span className="text-[#8A8F9C] text-[10px]">({rel})</span>}
                  <span className="text-[#E8452C] font-black mx-2 select-none">///</span>
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

