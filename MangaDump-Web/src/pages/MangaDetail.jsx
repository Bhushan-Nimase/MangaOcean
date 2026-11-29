import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/AuthContext.jsx'
import { useToast } from '../lib/ToastContext.jsx'
import { compactNumber, shortDate, timeAgo } from '../lib/format.js'
import SpineChip from '../components/ui/SpineChip.jsx'
import TypeBadge from '../components/ui/TypeBadge.jsx'
import Button from '../components/ui/Button.jsx'

export default function MangaDetail() {
  const { slug } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  const [manga, setManga] = useState(null)
  const [libraryStatus, setLibraryStatus] = useState({
    isFollowing: false,
    isLiked: false,
    lastChapterNumber: null,
    lastPageNumber: null,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [chapterSearch, setChapterSearch] = useState('')
  const [sortLatestFirst, setSortLatestFirst] = useState(false)
  const [descriptionExpanded, setDescriptionExpanded] = useState(false)

  // Fetch manga detail
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')

    api.manga
      .get(slug)
      .then((data) => {
        if (!cancelled) {
          setManga(data)
          setLoading(false)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.status === 404 ? 'Manga not found in archive.' : err.message)
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [slug])

  // Fetch user library status if authenticated
  useEffect(() => {
    if (!manga || !user) return
    let cancelled = false
    api.library
      .status(manga.id)
      .then((status) => {
        if (!cancelled && status) setLibraryStatus(status)
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
  }, [manga?.id, user])

  // Bookmark toggle (optimistic UI + rollback on error)
  const handleToggleBookmark = async () => {
    if (!user) {
      navigate('/login', { state: { from: `/series/${slug}` } })
      return
    }

    const previousState = libraryStatus.isFollowing
    const nextState = !previousState

    // Optimistic update
    setLibraryStatus((prev) => ({ ...prev, isFollowing: nextState }))
    setManga((prev) =>
      prev ? { ...prev, followerCount: prev.followerCount + (nextState ? 1 : -1) } : prev,
    )

    try {
      const res = await api.library.follow(manga.id, nextState)
      setLibraryStatus(res)
      if (nextState) {
        toast.success(`Bookmarked "${manga.title}" to your library.`)
      } else {
        toast.info(`Removed "${manga.title}" from library.`)
      }
    } catch {
      // Rollback
      setLibraryStatus((prev) => ({ ...prev, isFollowing: previousState }))
      setManga((prev) =>
        prev ? { ...prev, followerCount: prev.followerCount + (previousState ? 1 : -1) } : prev,
      )
      toast.error('Failed to update bookmark. Please try again.')
    }
  }

  // Filtered and sorted chapters
  const filteredChapters = useMemo(() => {
    if (!manga?.chapters) return []
    const q = chapterSearch.trim().toLowerCase()
    let list = q
      ? manga.chapters.filter(
          (c) => String(c.number).includes(q) || (c.title || '').toLowerCase().includes(q),
        )
      : manga.chapters

    return sortLatestFirst ? [...list].reverse() : list
  }, [manga?.chapters, chapterSearch, sortLatestFirst])

  if (loading) {
    return (
      <div className="w-full py-16 flex items-center justify-center">
        <div className="p-6 bg-[var(--surface)] border-2 border-[var(--border)] shadow-[2px_2px_0_var(--border)] text-center max-w-sm w-full">
          <div className="w-8 h-8 mx-auto mb-3 bg-[var(--accent)] text-[var(--accent-contrast)] text-[var(--text-primary)] font-heading font-black text-sm flex items-center justify-center border-2 border-[var(--border)] animate-spin">
            印
          </div>
          <p className="font-heading font-bold text-xs uppercase text-[var(--text-primary)]">
            RETRIEVING ARCHIVE PLATE...
          </p>
        </div>
      </div>
    )
  }

  if (error || !manga) {
    return (
      <div className="w-full py-16 text-center">
        <div className="max-w-md mx-auto p-6 bg-[var(--surface)] border-2 border-[var(--accent)] shadow-[2px_2px_0_var(--border)]">
          <h2 className="font-heading font-bold text-lg uppercase text-[var(--accent)] mb-2">
            TITLE NOT FOUND
          </h2>
          <p className="font-sans text-xs text-[var(--text-muted)] mb-4">{error}</p>
          <Link to="/browse" className="btn-ink-primary">
            RETURN TO CATALOG
          </Link>
        </div>
      </div>
    )
  }

  // Resume target chapter
  const resumeChapterNumber =
    libraryStatus.lastChapterNumber ??
    (manga.chapters && manga.chapters.length > 0 ? manga.chapters[0].number : 1)

  return (
    <div className="w-full flex flex-col gap-8 select-none">
      {/* ====================================================================
          1. HEADER DOSSIER PANEL (Cover + Info)
          ==================================================================== */}
      <section className="relative w-full bg-[var(--surface)] border-2 border-[var(--border)] shadow-[4px_4px_0_var(--border)] overflow-hidden p-4 sm:p-6 lg:p-8">
        <div className="halftone-overlay pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row gap-6 lg:gap-8 items-start">
          {/* Cover Art (2:3 aspect ratio) */}
          <div className="w-44 sm:w-56 lg:w-64 shrink-0 mx-auto md:mx-0">
            <div className="relative aspect-[2/3] w-full border-2 border-[var(--border)] shadow-[2px_2px_0_var(--border)] bg-[var(--bg)] overflow-hidden">
              {manga.coverImageUrl ? (
                <img
                  src={manga.coverImageUrl}
                  alt={manga.title}
                  width={260}
                  height={390}
                  loading="eager"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs font-mono text-[var(--text-muted)]">
                  NO COVER
                </div>
              )}
            </div>
          </div>

          {/* Metadata Block */}
          <div className="flex-1 min-w-0 flex flex-col justify-between w-full">
            <div>
              {/* Badges line */}
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <TypeBadge genres={manga.genres} />
                <SpineChip status={manga.status} />
                {manga.releaseYear && (
                  <span className="font-mono text-xs text-[var(--text-muted)] px-2 py-0.5 bg-[var(--bg)] border border-[var(--border)]">
                    {manga.releaseYear}
                  </span>
                )}
              </div>

              {/* Title */}
              <h1 className="font-heading font-black text-2xl sm:text-4xl lg:text-5xl uppercase tracking-tight text-[var(--text-primary)] leading-tight">
                {manga.title}
              </h1>

              {/* Author & Artist */}
              {(manga.author || manga.artist) && (
                <p className="font-mono text-xs text-[var(--text-muted)] mt-1 uppercase">
                  {manga.author && <span>STORY: <strong className="text-[var(--text-primary)]">{manga.author}</strong></span>}
                  {manga.author && manga.artist && <span className="mx-2">•</span>}
                  {manga.artist && <span>ART: <strong className="text-[var(--text-primary)]">{manga.artist}</strong></span>}
                </p>
              )}

              {/* Rating & Stats (Mustard Accent) */}
              <div className="flex items-center gap-4 my-3 text-xs font-mono">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[var(--bg)] text-[var(--text-muted)] border-2 border-[var(--border)] font-bold">
                  ★ 4.9 <span className="text-[var(--text-muted)] font-normal">({compactNumber(manga.followerCount)} READERS)</span>
                </span>
                <span className="text-[var(--text-muted)]">
                  {manga.chapters?.length || 0} CHAPTERS
                </span>
              </div>

              {/* Genre Chips */}
              {manga.genres && manga.genres.length > 0 && (
                <div className="flex flex-wrap gap-1.5 my-3">
                  {manga.genres.map((g) => (
                    <Link
                      key={g.id || g.slug}
                      to={`/browse?genre=${encodeURIComponent(g.slug)}`}
                      className="px-2.5 py-1 bg-[var(--bg)] hover:bg-[var(--accent)] text-[var(--text-primary)] text-xs font-mono uppercase border border-[var(--border)] transition-colors"
                    >
                      #{g.name}
                    </Link>
                  ))}
                </div>
              )}

              {/* Synopsis */}
              <div className="mt-3 text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed max-w-3xl">
                <p className={descriptionExpanded ? '' : 'line-clamp-3'}>
                  {manga.description || 'No summary registered for this title.'}
                </p>
                {manga.description && manga.description.length > 200 && (
                  <button
                    type="button"
                    onClick={() => setDescriptionExpanded((v) => !v)}
                    className="text-[var(--accent)] font-mono font-bold text-xs mt-1 hover:underline focus:outline-none"
                  >
                    {descriptionExpanded ? 'SHOW LESS ▲' : 'READ MORE ▼'}
                  </button>
                )}
              </div>
            </div>

            {/* Action Buttons: Read & Bookmark */}
            <div className="flex flex-wrap items-center gap-3 pt-6 mt-4 border-t border-[var(--border)]">
              <Link
                to={`/series/${encodeURIComponent(slug)}/chapter/${resumeChapterNumber}`}
                className="btn-ink-primary !py-2.5 !px-5 text-sm"
              >
                {libraryStatus.lastChapterNumber
                  ? `CONTINUE CH. ${libraryStatus.lastChapterNumber}`
                  : 'START READING →'}
              </Link>

              <Button
                variant={libraryStatus.isFollowing ? 'secondary' : 'outline'}
                onClick={handleToggleBookmark}
                className={libraryStatus.isFollowing ? '!border-[var(--border)] !text-[var(--text-muted)]' : ''}
              >
                {libraryStatus.isFollowing ? '★ BOOKMARKED' : '☆ BOOKMARK'}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          2. CHAPTER ARCHIVE LIST
          ==================================================================== */}
      <section className="w-full flex flex-col gap-4">
        {/* Controls: Search & Sort Chapters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b-2 border-[var(--border)]">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[var(--accent)] text-[var(--accent-contrast)]" />
            <h2 className="font-heading font-black text-lg sm:text-xl uppercase tracking-tight text-[var(--text-primary)]">
              SERIALIZED CHAPTERS ({manga.chapters?.length || 0})
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="search"
              placeholder="FILTER CHAPTER #..."
              value={chapterSearch}
              onChange={(e) => setChapterSearch(e.target.value)}
              className="bg-[var(--surface)] text-[var(--text-primary)] placeholder-[var(--text-muted)] text-xs font-mono px-3 py-1.5 border-2 border-[var(--border)] shadow-[1px_1px_0_var(--border)] focus:outline-none min-h-[44px]"
            />
            <button
              type="button"
              onClick={() => setSortLatestFirst((v) => !v)}
              className="px-3 py-1.5 bg-[var(--surface)] hover:bg-[var(--surface)] text-[var(--text-primary)] text-xs font-mono uppercase font-bold border-2 border-[var(--border)] shadow-[1px_1px_0_var(--border)] touch-target"
            >
              {sortLatestFirst ? 'LATEST FIRST' : 'FIRST FIRST'}
            </button>
          </div>
        </div>

        {/* Chapter List */}
        <div className="flex flex-col gap-2">
          {filteredChapters.length > 0 ? (
            filteredChapters.map((ch) => {
              const isCurrentReading = libraryStatus.lastChapterNumber === ch.number
              return (
                <Link
                  key={ch.id}
                  to={`/series/${encodeURIComponent(slug)}/chapter/${ch.number}`}
                  className={`flex items-center justify-between p-3.5 bg-[var(--surface)] border-2 border-[var(--border)] shadow-[1px_1px_0_var(--border)] hover:border-[var(--accent)] hover:translate-x-1 transition-all touch-target ${
                    isCurrentReading ? 'border-[var(--accent)]' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="px-2 py-0.5 bg-[var(--bg)] text-[var(--text-primary)] font-mono text-xs font-bold border border-[var(--border)]">
                      CH. {ch.number}
                    </span>
                    <span className="font-heading font-bold text-sm text-[var(--text-primary)] truncate max-w-xs sm:max-w-md">
                      {ch.title || `Chapter ${ch.number}`}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-mono text-[var(--text-muted)] shrink-0">
                    {ch.pageCount > 0 && <span>{ch.pageCount}P</span>}
                    <span>{shortDate(ch.publishedAt) || timeAgo(ch.publishedAt)}</span>
                    <span className="text-[var(--accent)]">→</span>
                  </div>
                </Link>
              )
            })
          ) : (
            <div className="p-8 text-center bg-[var(--surface)] border-2 border-[var(--border)]">
              <p className="font-mono text-xs text-[var(--text-muted)]">No matching chapters found.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
