import { Link } from 'react-router-dom'

export default function GenreRail({ genres = [], activeGenre = null }) {
  if (!genres || genres.length === 0) return null

  return (
    <div className="w-full my-6">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 bg-[#E8452C]" />
          <h2 className="font-heading font-extrabold text-sm uppercase tracking-wider text-[#F2EDE4]">
            GENRE ARCHIVES
          </h2>
        </div>
        <Link
          to="/browse"
          className="text-xs font-mono font-semibold text-[#8A8F9C] hover:text-[#E8452C] transition-colors"
        >
          ALL CATEGORIES →
        </Link>
      </div>

      {/* Horizontal scrollable rail */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none no-scrollbar">
        <Link
          to="/browse"
          className={`shrink-0 px-3.5 py-1.5 font-mono text-xs font-bold uppercase tracking-wider border-2 border-black shadow-[2px_2px_0_#000] transition-transform active:translate-y-0.5 ${
            !activeGenre
              ? 'bg-[#E8452C] text-[#F2EDE4]'
              : 'bg-[#171921] text-[#8A8F9C] hover:text-[#F2EDE4] hover:bg-[#1E2230]'
          }`}
        >
          ALL
        </Link>
        {genres.map((g) => {
          const isActive = activeGenre === g.slug
          return (
            <Link
              key={g.id || g.slug}
              to={`/browse?genre=${encodeURIComponent(g.slug)}`}
              className={`shrink-0 px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider border-2 border-black shadow-[2px_2px_0_#000] transition-transform active:translate-y-0.5 ${
                isActive
                  ? 'bg-[#E8452C] text-[#F2EDE4]'
                  : 'bg-[#171921] text-[#8A8F9C] hover:text-[#F2EDE4] hover:bg-[#1E2230]'
              }`}
            >
              {g.name}
            </Link>
          )
        })}
      </div>
    </div>
  )
}

