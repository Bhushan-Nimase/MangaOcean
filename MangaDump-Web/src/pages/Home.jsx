import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api.js'
import FeaturedCarousel from '../components/home/FeaturedCarousel.jsx'
import MarqueeTicker from '../components/ui/MarqueeTicker.jsx'
import GenreRail from '../components/home/GenreRail.jsx'
import HorizontalMangaRow from '../components/home/HorizontalMangaRow.jsx'
import SpeedLineDivider from '../components/ui/SpeedLineDivider.jsx'
import Footer from '../components/layout/Footer.jsx'

export default function Home() {
  // Query 1: Home feed from real API
  const {
    data: homeData,
    isLoading: isHomeLoading,
    isError: isHomeError,
    error: homeError,
    refetch: refetchHome,
  } = useQuery({
    queryKey: ['homeFeed'],
    queryFn: () => api.home(),
    staleTime: 60 * 1000,
  })

  // Query 2: Genres list
  const { data: genres } = useQuery({
    queryKey: ['genresList'],
    queryFn: () => api.genres.list(),
    staleTime: 5 * 60 * 1000,
  })

  if (isHomeError) {
    return (
      <div className="w-full py-16 text-center">
        <div className="max-w-md mx-auto p-6 bg-[var(--surface)] border-2 border-[var(--accent)] shadow-[2px_2px_0_var(--border)]">
          <div className="w-10 h-10 mx-auto mb-3 bg-[var(--accent)] text-[var(--accent-contrast)] text-[var(--text-primary)] font-heading font-black text-xl flex items-center justify-center border-2 border-[var(--border)]">
            !
          </div>
          <h2 className="font-heading font-bold text-xl text-[var(--text-primary)] uppercase tracking-tight">
            PRESS SYSTEM MALFUNCTION
          </h2>
          <p className="font-sans text-xs text-[var(--text-muted)] mt-2">
            {homeError?.message || 'Failed to connect to the manga dispatch server.'}
          </p>
          <button
            type="button"
            onClick={() => refetchHome()}
            className="btn-ink-primary mt-5"
          >
            RETRY CONNECTION
          </button>
        </div>
      </div>
    )
  }

  const featured = homeData?.featured || []
  const latest = homeData?.latest || []
  const topFollowed = homeData?.topFollowed || []
  const newlyAdded = homeData?.newlyAdded || []

  return (
    <div className="w-full flex flex-col">
      {/* 1. Hero Spotlight Carousel */}
      {isHomeLoading ? (
        <div className="w-full h-80 sm:h-96 print-skeleton border-2 border-[var(--border)] my-4" />
      ) : (
        <FeaturedCarousel featured={featured} />
      )}

      {/* 2. Marquee Ticker Strip directly under hero */}
      <MarqueeTicker items={latest} />

      {/* 3. Genre Filter Rail */}
      <GenreRail genres={genres || []} />

      <SpeedLineDivider className="!my-4" />

      {/* 4. Horizontal Scroll Row: POPULAR THIS WEEK */}
      <HorizontalMangaRow
        title="POPULAR THIS WEEK"
        subtitle="READER RANKINGS"
        items={topFollowed}
        isLoading={isHomeLoading}
        badgeColor="bg-[var(--surface)]"
      />

      {/* 5. Horizontal Scroll Row: LATEST UPDATES */}
      <HorizontalMangaRow
        title="LATEST UPDATES"
        subtitle="FRESH FROM THE PRESS"
        items={latest}
        isLoading={isHomeLoading}
        badgeColor="bg-[var(--accent)] text-[var(--accent-contrast)]"
      />

      {/* 6. Horizontal Scroll Row: NEW RELEASES */}
      <HorizontalMangaRow
        title="NEW RELEASES"
        subtitle="JUST SERIALIZED"
        items={newlyAdded}
        isLoading={isHomeLoading}
        badgeColor="bg-[var(--surface)]"
      />

      <SpeedLineDivider className="!my-6" />

      {/* 7. Footer */}
      <Footer />
    </div>
  )
}
