import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../lib/api.js'
import Card from '../components/ui/Card.jsx'
import SkeletonCard from '../components/ui/SkeletonCard.jsx'
import Button from '../components/ui/Button.jsx'

const STATUSES = ['Ongoing', 'Completed', 'Hiatus', 'Cancelled']
const TYPES = ['MANGA', 'MANHWA', 'MANHUA']
const SORTS = [
  { id: 'updated', label: 'RECENTLY UPDATED' },
  { id: 'newest', label: 'NEWLY ADDED' },
  { id: 'popular', label: 'MOST POPULAR' },
  { id: 'chapters', label: 'MOST CHAPTERS' },
  { id: 'title', label: 'TITLE A–Z' },
]

export default function Browse() {
  const [params, setParams] = useSearchParams()
  const initialSearch = params.get('search') || params.get('q') || ''
  const initialGenre = params.get('genre') || ''

  const [genres, setGenres] = useState([])
  const [search, setSearch] = useState(initialSearch)
  const [selectedGenre, setSelectedGenre] = useState(initialGenre)
  const [selectedStatus, setSelectedStatus] = useState('')
  const [selectedType, setSelectedType] = useState('')
  const [sort, setSort] = useState('updated')
  const [page, setPage] = useState(1)

  const [mangaList, setMangaList] = useState([])
  const [totalCount, setTotalCount] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false)

  // Fetch genres once
  useEffect(() => {
    api.genres.list().then(setGenres).catch(() => {})
  }, [])

  // Sync from URL search params
  useEffect(() => {
    const q = params.get('search') || params.get('q') || ''
    const g = params.get('genre') || ''
    setSearch(q)
    if (g) setSelectedGenre(g)
  }, [params])

  // Fetch manga on filter/page change
  useEffect(() => {
    let cancelled = false
    setLoading(true)

    // Build API query parameters
    const query = {
      search: search.trim() || undefined,
      genres: selectedGenre || undefined,
      status: selectedStatus || undefined,
      sort: sort !== 'updated' ? sort : undefined,
      page,
      pageSize: 24,
    }

    api.manga
      .list(query)
      .then((res) => {
        if (cancelled) return
        let items = res.items || []
        // Client-side type filter if selected (since backend has no dedicated type column)
        if (selectedType) {
          items = items.filter((m) => {
            const gList = (m.genres || []).map((g) => (typeof g === 'string' ? g : g.slug).toLowerCase())
            if (selectedType === 'MANHWA') return gList.includes('manhwa')
            if (selectedType === 'MANHUA') return gList.includes('manhua')
            return !gList.includes('manhwa') && !gList.includes('manhua')
          })
        }
        setMangaList(items)
        setTotalCount(res.totalCount || 0)
        setTotalPages(res.totalPages || 1)
        setLoading(false)
      })
      .catch(() => {
        if (!cancelled) {
          setMangaList([])
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [search, selectedGenre, selectedStatus, selectedType, sort, page])

  const resetFilters = () => {
    setSelectedGenre('')
    setSelectedStatus('')
    setSelectedType('')
    setSort('updated')
    setSearch('')
    setPage(1)
    setParams({})
  }

  const hasActiveFilters = Boolean(
    selectedGenre || selectedStatus || selectedType || sort !== 'updated' || search,
  )

  return (
    <div className="w-full flex flex-col gap-6 select-none">
      {/* Page Title & Active Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b-2 border-black">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 bg-[#E8452C] border border-black shadow-[1px_1px_0_#000]" />
            <h1 className="font-heading font-black text-2xl sm:text-3xl uppercase tracking-tight text-[#F2EDE4]">
              CATALOG ARCHIVE
            </h1>
          </div>
          <p className="font-mono text-xs text-[#8A8F9C] mt-1">
            {loading ? 'CATALOGING DISPATCHES...' : `${totalCount} TITLES INDEXED`}
          </p>
        </div>

        {/* Filter Toggle on Mobile & Sort Dropdown */}
        <div className="flex items-center gap-2.5">
          {/* Mobile Filter Button */}
          <button
            type="button"
            onClick={() => setFilterDrawerOpen((v) => !v)}
            className="lg:hidden flex items-center gap-1.5 px-3 py-2 bg-[#171921] hover:bg-[#1E2230] text-[#F2EDE4] font-heading font-bold text-xs uppercase border-2 border-black shadow-[2px_2px_0_#000] touch-target"
          >
            <span>FILTERS</span>
            {(selectedGenre || selectedStatus || selectedType) && (
              <span className="w-2 h-2 rounded-full bg-[#E8452C]" />
            )}
          </button>

          {/* Sort Dropdown */}
          <div className="flex items-center bg-[#171921] border-2 border-black shadow-[2px_2px_0_#000] px-2 py-1">
            <span className="font-mono text-[10px] text-[#8A8F9C] uppercase mr-1.5 hidden sm:inline">
              SORT:
            </span>
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value)
                setPage(1)
              }}
              aria-label="Sort manga order"
              className="bg-transparent text-[#F2EDE4] font-mono text-xs uppercase focus:outline-none cursor-pointer"
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id} className="bg-[#171921] text-[#F2EDE4]">
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Browse Layout: Filter Sidebar (Desktop) + Manga Grid */}
      <div className="flex items-start gap-6 w-full">
        {/* ==================================================================
            1. FILTER SIDEBAR (Desktop: sticky, Mobile: modal drawer)
            ================================================================== */}
        <aside
          aria-label="Filter Options"
          className={`${
            filterDrawerOpen ? 'fixed inset-0 z-50 p-4 bg-black/80 flex items-center justify-center' : 'hidden lg:block'
          } lg:relative lg:inset-auto lg:p-0 lg:bg-transparent lg:w-60 shrink-0`}
        >
          <div className="bg-[#171921] border-2 border-black shadow-[4px_4px_0_#000] p-4 flex flex-col gap-5 w-full max-w-sm max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b-2 border-black">
              <span className="font-heading font-black text-sm uppercase tracking-wider text-[#F2EDE4]">
                REFINE CATALOG
              </span>
              {filterDrawerOpen && (
                <button
                  type="button"
                  onClick={() => setFilterDrawerOpen(false)}
                  className="w-8 h-8 flex items-center justify-center bg-[#0E0F13] text-[#F2EDE4] font-mono text-xs border border-black"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Type Filter */}
            <div>
              <span className="font-mono text-xs text-[#8A8F9C] font-bold uppercase block mb-2">
                PUBLICATION TYPE
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedType('')}
                  className={`px-2.5 py-1 text-xs font-mono font-bold uppercase border border-black ${
                    !selectedType ? 'bg-[#E8452C] text-[#F2EDE4]' : 'bg-[#0E0F13] text-[#8A8F9C] hover:text-[#F2EDE4]'
                  }`}
                >
                  ALL
                </button>
                {TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSelectedType(t === selectedType ? '' : t)}
                    className={`px-2.5 py-1 text-xs font-mono font-bold uppercase border border-black ${
                      selectedType === t
                        ? 'bg-[#E8452C] text-[#F2EDE4]'
                        : 'bg-[#0E0F13] text-[#8A8F9C] hover:text-[#F2EDE4]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Status Filter */}
            <div>
              <span className="font-mono text-xs text-[#8A8F9C] font-bold uppercase block mb-2">
                SERIALIZATION STATUS
              </span>
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedStatus('')}
                  className={`text-left px-2 py-1 text-xs font-mono uppercase border border-transparent ${
                    !selectedStatus ? 'bg-[#0E0F13] text-[#3FB27F] font-bold' : 'text-[#8A8F9C] hover:text-[#F2EDE4]'
                  }`}
                >
                  ● ALL STATUSES
                </button>
                {STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setSelectedStatus(st === selectedStatus ? '' : st)}
                    className={`text-left px-2 py-1 text-xs font-mono uppercase border border-transparent ${
                      selectedStatus === st
                        ? 'bg-[#0E0F13] text-[#3FB27F] font-bold'
                        : 'text-[#8A8F9C] hover:text-[#F2EDE4]'
                    }`}
                  >
                    ● {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Genre Filter */}
            <div>
              <span className="font-mono text-xs text-[#8A8F9C] font-bold uppercase block mb-2">
                GENRES
              </span>
              <div className="flex flex-wrap gap-1 max-h-48 overflow-y-auto pr-1">
                <button
                  type="button"
                  onClick={() => setSelectedGenre('')}
                  className={`px-2 py-0.5 text-xs font-mono uppercase border border-black ${
                    !selectedGenre ? 'bg-[#E8452C] text-[#F2EDE4]' : 'bg-[#0E0F13] text-[#8A8F9C] hover:text-[#F2EDE4]'
                  }`}
                >
                  ALL
                </button>
                {genres.map((g) => (
                  <button
                    key={g.id || g.slug}
                    type="button"
                    onClick={() => setSelectedGenre(g.slug === selectedGenre ? '' : g.slug)}
                    className={`px-2 py-0.5 text-xs font-mono uppercase border border-black ${
                      selectedGenre === g.slug
                        ? 'bg-[#E8452C] text-[#F2EDE4]'
                        : 'bg-[#0E0F13] text-[#8A8F9C] hover:text-[#F2EDE4]'
                    }`}
                  >
                    {g.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Reset Filters Button */}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="w-full py-2 bg-[#0E0F13] hover:bg-[#E8452C] text-[#F2EDE4] font-heading font-bold text-xs uppercase border-2 border-black shadow-[2px_2px_0_#000] transition-colors"
              >
                RESET ALL FILTERS
              </button>
            )}
          </div>
        </aside>

        {/* ==================================================================
            2. RESPONSIVE MANGA CARD GRID (2 cols mobile -> 6 cols desktop)
            ================================================================== */}
        <div className="flex-1 min-w-0">
          {/* Active Filter Chips */}
          {hasActiveFilters && (
            <div className="flex items-center gap-2 flex-wrap mb-4 pb-2 border-b border-[#1E2230]">
              <span className="font-mono text-xs text-[#8A8F9C] uppercase">ACTIVE:</span>
              {selectedType && (
                <span className="px-2 py-0.5 bg-[#E8452C] text-[#F2EDE4] font-mono text-[11px] font-bold border border-black flex items-center gap-1">
                  TYPE: {selectedType}
                  <button type="button" onClick={() => setSelectedType('')}>✕</button>
                </span>
              )}
              {selectedStatus && (
                <span className="px-2 py-0.5 bg-[#3FB27F] text-[#0E0F13] font-mono text-[11px] font-bold border border-black flex items-center gap-1">
                  STATUS: {selectedStatus}
                  <button type="button" onClick={() => setSelectedStatus('')}>✕</button>
                </span>
              )}
              {selectedGenre && (
                <span className="px-2 py-0.5 bg-[#E8B44A] text-[#0E0F13] font-mono text-[11px] font-bold border border-black flex items-center gap-1">
                  GENRE: {selectedGenre.toUpperCase()}
                  <button type="button" onClick={() => setSelectedGenre('')}>✕</button>
                </span>
              )}
              {search && (
                <span className="px-2 py-0.5 bg-[#171921] text-[#F2EDE4] font-mono text-[11px] font-bold border border-black flex items-center gap-1">
                  QUERY: "{search}"
                  <button type="button" onClick={() => setSearch('')}>✕</button>
                </span>
              )}
            </div>
          )}

          {/* Grid: 2 cols mobile → 3-4 cols tablet → 5-6 cols desktop */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-5">
            {loading ? (
              <SkeletonCard count={12} />
            ) : mangaList.length > 0 ? (
              mangaList.map((m) => <Card key={m.id} manga={m} />)
            ) : (
              <div className="col-span-full py-20 text-center bg-[#171921] border-2 border-black shadow-[4px_4px_0_#000] p-8">
                <p className="font-heading font-black text-lg text-[#F2EDE4] uppercase">
                  NO TITLES MATCH YOUR QUERY
                </p>
                <p className="font-sans text-xs text-[#8A8F9C] mt-1 mb-4">
                  Try clearing some filter criteria or adjusting your search keywords.
                </p>
                <Button variant="primary" size="sm" onClick={resetFilters}>
                  CLEAR ALL FILTERS
                </Button>
              </div>
            )}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-10">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                ← PREV
              </Button>
              <span className="font-mono text-xs text-[#8A8F9C]">
                PAGE <span className="text-[#F2EDE4] font-bold">{page}</span> OF {totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                NEXT →
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

