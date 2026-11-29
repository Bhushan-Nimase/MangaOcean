import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/AuthContext.jsx'

const MODE_STORAGE_KEY = 'ink-reader-mode' // 'webtoon' | 'single'
const FIT_STORAGE_KEY = 'ink-reader-fit'   // 'contained' | 'wide' | 'full'

export default function Reader() {
  const { slug, number } = useParams()
  const [search] = useSearchParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const startPage = Math.max(1, Number(search.get('page')) || 1)

  // Chapter state
  const [chapter, setChapter] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [currentPage, setCurrentPage] = useState(startPage)

  // Reading Mode: 'webtoon' vs 'single'
  const [mode, setMode] = useState(() => {
    try {
      return localStorage.getItem(MODE_STORAGE_KEY) || 'webtoon'
    } catch {
      return 'webtoon'
    }
  })

  // Fit Width in webtoon mode
  const [fit, setFit] = useState(() => {
    try {
      return localStorage.getItem(FIT_STORAGE_KEY) || 'contained'
    } catch {
      return 'contained'
    }
  })

  // UI Chrome auto-hiding
  const [showChrome, setShowChrome] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(() => Boolean(document.fullscreenElement))

  // Refs for progress and scroll restoration
  const trackingRef = useRef(false)
  const pendingProgress = useRef(null)
  const webtoonContainerRef = useRef(null)
  const scrollSaveTimeout = useRef(null)

  // Listen for native fullscreen changes
  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', handleFsChange)
    return () => document.removeEventListener('fullscreenchange', handleFsChange)
  }, [])

  // Toggle Mode choice
  const toggleMode = useCallback(() => {
    setMode((prev) => {
      const next = prev === 'webtoon' ? 'single' : 'webtoon'
      try {
        localStorage.setItem(MODE_STORAGE_KEY, next)
      } catch {}
      return next
    })
  }, [])

  // Cycle Fit Width
  const cycleFit = useCallback(() => {
    const fits = ['contained', 'wide', 'full']
    setFit((prev) => {
      const next = fits[(fits.indexOf(prev) + 1) % fits.length]
      try {
        localStorage.setItem(FIT_STORAGE_KEY, next)
      } catch {}
      return next
    })
  }, [])

  // Fullscreen API toggle
  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {})
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {})
    }
  }, [])

  // Load Chapter Data & Restore Scroll
  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    setChapter(null)
    setCurrentPage(startPage)
    trackingRef.current = false

    api.chapters
      .read(slug, number)
      .then((data) => {
        if (!active) return
        setChapter(data)
        setLoading(false)

        // Restore saved scroll position per chapter if in webtoon mode
        setTimeout(() => {
          trackingRef.current = true
          try {
            const savedScroll = sessionStorage.getItem(`ink-scroll-${data.id}`)
            if (savedScroll && webtoonContainerRef.current) {
              webtoonContainerRef.current.scrollTop = Number(savedScroll)
            }
          } catch {}
        }, 150)
      })
      .catch((err) => {
        if (!active) return
        setError(err.status === 404 ? 'Chapter not found in archive.' : err.message)
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [slug, number, startPage])

  const pages = chapter?.pages || []
  const totalPages = pages.length

  // Preload Next 2 Images
  useEffect(() => {
    if (!pages || pages.length === 0) return
    const nextIndices = [currentPage, currentPage + 1]
    nextIndices.forEach((idx) => {
      if (idx < pages.length && pages[idx]?.imageUrl) {
        const img = new Image()
        img.src = pages[idx].imageUrl
      }
    })
  }, [currentPage, pages])

  // Save Reading Progress
  const flushProgress = useCallback(() => {
    const p = pendingProgress.current
    if (!p) return
    pendingProgress.current = null
    api.library.progress(p.mangaId, p.number, p.page).catch(() => {})
  }, [])

  useEffect(() => {
    if (!user || !chapter || !trackingRef.current) return
    pendingProgress.current = {
      mangaId: chapter.mangaId,
      number: chapter.number,
      page: currentPage,
    }
    const timer = setTimeout(flushProgress, 2000)
    return () => clearTimeout(timer)
  }, [user, chapter, currentPage, flushProgress])

  // Save scroll position per chapter (debounced)
  const handleScroll = (e) => {
    if (mode !== 'webtoon' || !chapter) return
    const top = e.currentTarget.scrollTop
    clearTimeout(scrollSaveTimeout.current)
    scrollSaveTimeout.current = setTimeout(() => {
      try {
        sessionStorage.setItem(`ink-scroll-${chapter.id}`, String(top))
      } catch {}
    }, 200)
  }

  // Navigation between chapters
  const goToChapter = useCallback(
    (num) => {
      if (num == null) return
      navigate(`/series/${encodeURIComponent(slug)}/chapter/${num}`)
    },
    [navigate, slug],
  )

  // Single-Page Next / Prev
  const nextPage = useCallback(() => {
    if (mode === 'single') {
      if (currentPage < totalPages) {
        setCurrentPage((p) => p + 1)
      } else if (chapter?.nextNumber != null) {
        goToChapter(chapter.nextNumber)
      }
    }
  }, [mode, currentPage, totalPages, chapter, goToChapter])

  const prevPage = useCallback(() => {
    if (mode === 'single') {
      if (currentPage > 1) {
        setCurrentPage((p) => p - 1)
      } else if (chapter?.previousNumber != null) {
        goToChapter(chapter.previousNumber)
      }
    }
  }, [mode, currentPage, chapter, goToChapter])

  // Webtoon visible page tracking via IntersectionObserver
  useEffect(() => {
    if (mode !== 'webtoon' || !chapter || pages.length === 0) return
    const container = webtoonContainerRef.current
    if (!container) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (!trackingRef.current) return
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const pageNum = Number(entry.target.dataset.page)
            if (pageNum) setCurrentPage(pageNum)
          }
        }
      },
      {
        root: container,
        rootMargin: '-40% 0px -40% 0px',
      },
    )

    container.querySelectorAll('[data-page]').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [mode, chapter, pages])

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return

      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        if (mode === 'single') {
          e.preventDefault()
          nextPage()
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        if (mode === 'single') {
          e.preventDefault()
          prevPage()
        }
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault()
        toggleFullscreen()
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault()
        toggleMode()
      } else if (e.key === 'h' || e.key === 'H' || e.key === ' ') {
        e.preventDefault()
        setShowChrome((v) => !v)
      } else if (e.key === 'Escape') {
        setShowChrome(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mode, nextPage, prevPage, toggleFullscreen, toggleMode])

  // Single-Page 3-Way Tap Zone Click
  const handleSinglePageClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = (e.clientX - rect.left) / rect.width
    // Left 30%: Previous
    if (ratio < 0.3) {
      prevPage()
    }
    // Right 30%: Next
    else if (ratio > 0.7) {
      nextPage()
    }
    // Center 40%: Toggle UI chrome
    else {
      setShowChrome((prev) => !prev)
    }
  }

  // Page slider scrub handler
  const handleSliderChange = (e) => {
    const pageNum = Number(e.target.value)
    setCurrentPage(pageNum)
    if (mode === 'webtoon') {
      const el = document.getElementById(`page-${pageNum}`)
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const fitWidthClasses = {
    contained: 'max-w-3xl lg:max-w-4xl',
    wide: 'max-w-5xl xl:max-w-6xl',
    full: 'max-w-none w-full px-0',
  }[fit] || 'max-w-3xl lg:max-w-4xl'

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 h-[100dvh] w-screen bg-[var(--bg)] flex items-center justify-center p-4">
        <div className="p-6 bg-[var(--surface)] border-2 border-[var(--border)] shadow-[2px_2px_0_var(--border)] text-center max-w-sm w-full">
          <div className="w-8 h-8 mx-auto mb-3 bg-[var(--accent)] text-[var(--accent-contrast)] text-[var(--text-primary)] font-heading font-black text-sm flex items-center justify-center border-2 border-[var(--border)] animate-spin">
            印
          </div>
          <p className="font-heading font-bold text-xs uppercase text-[var(--text-primary)]">
            MOUNTING CHAPTER PLATES...
          </p>
        </div>
      </div>
    )
  }

  if (error || !chapter) {
    return (
      <div className="fixed inset-0 z-50 h-[100dvh] w-screen bg-[var(--bg)] flex items-center justify-center p-4">
        <div className="p-6 bg-[var(--surface)] border-2 border-[var(--accent)] shadow-[2px_2px_0_var(--border)] text-center max-w-sm w-full">
          <h2 className="font-heading font-bold text-base uppercase text-[var(--accent)] mb-2">
            PRESS ERROR
          </h2>
          <p className="font-sans text-xs text-[var(--text-muted)] mb-4">{error}</p>
          <Link to={`/series/${encodeURIComponent(slug)}`} className="btn-ink-primary">
            RETURN TO DOSSIER
          </Link>
        </div>
      </div>
    )
  }

  const currentSinglePage = pages[currentPage - 1] || pages[0]

  return (
    <div className="fixed inset-0 z-50 h-[100dvh] max-h-[100dvh] w-screen overflow-hidden bg-[var(--bg)] text-[var(--text-primary)] select-none flex flex-col">
      {/* ====================================================================
          1. AUTO-HIDING TOP CONTROL BAR
          ==================================================================== */}
      {showChrome && (
        <header
          role="toolbar"
          className="absolute top-0 inset-x-0 z-40 bg-[var(--bg)]/95 border-b-2 border-[var(--border)] pt-safe px-3 sm:px-6 backdrop-blur-md"
        >
          <div className="flex items-center justify-between h-14 max-w-7xl mx-auto gap-2">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <Link
                to={`/series/${encodeURIComponent(slug)}`}
                className="px-2.5 py-1.5 bg-[var(--surface)] hover:bg-[var(--accent)] text-[var(--text-primary)] font-heading font-bold text-xs uppercase border-2 border-[var(--border)] shadow-[1px_1px_0_var(--border)] touch-target"
              >
                ← BACK
              </Link>
              <div className="flex flex-col min-w-0">
                <span className="font-heading font-bold text-xs sm:text-sm text-[var(--text-primary)] truncate max-w-[140px] sm:max-w-xs">
                  {chapter.mangaTitle}
                </span>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  CH. {chapter.number} {chapter.title ? `— ${chapter.title}` : ''}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Reading Mode Switcher */}
              <button
                type="button"
                onClick={toggleMode}
                className="px-2.5 py-1.5 bg-[var(--surface)] hover:bg-[var(--surface)] text-[var(--text-primary)] font-mono text-xs font-bold uppercase border-2 border-[var(--border)] shadow-[1px_1px_0_var(--border)] touch-target"
                title="Toggle Reading Mode (M)"
              >
                {mode === 'webtoon' ? '📜 STRIP' : '📄 SINGLE'}
              </button>

              {/* View Width (Webtoon mode only) */}
              {mode === 'webtoon' && (
                <button
                  type="button"
                  onClick={cycleFit}
                  className="hidden sm:flex px-2.5 py-1.5 bg-[var(--surface)] text-[var(--text-muted)] font-mono text-xs border-2 border-[var(--border)] touch-target"
                  title="Cycle view width"
                >
                  {fit.toUpperCase()}
                </button>
              )}

              {/* Fullscreen API Toggle */}
              <button
                type="button"
                onClick={toggleFullscreen}
                className="hidden sm:flex px-2.5 py-1.5 bg-[var(--surface)] text-[var(--text-muted)] font-mono text-xs border-2 border-[var(--border)] touch-target"
                title="Toggle Fullscreen (F)"
              >
                {isFullscreen ? 'EXIT 🗗' : 'FULL 🗖'}
              </button>

              {/* Next Chapter Navigation Button */}
              <button
                type="button"
                disabled={chapter.nextNumber == null}
                onClick={() => goToChapter(chapter.nextNumber)}
                className="px-3 py-1.5 bg-[var(--accent)] text-[var(--accent-contrast)] disabled:bg-[var(--surface)] text-[var(--text-primary)] font-heading font-bold text-xs uppercase border-2 border-[var(--border)] shadow-[1px_1px_0_var(--border)] touch-target disabled:opacity-40"
              >
                NEXT →
              </button>
            </div>
          </div>
        </header>
      )}

      {/* ====================================================================
          2. DUAL READING MODES
          ==================================================================== */}

      {/* MODE A: VERTICAL WEBTOON MODE */}
      {mode === 'webtoon' ? (
        <div
          ref={webtoonContainerRef}
          onScroll={handleScroll}
          onClick={(e) => {
            if (e.target.tagName === 'IMG' || e.target === e.currentTarget) {
              setShowChrome((v) => !v)
            }
          }}
          className="flex-1 w-full h-full overflow-y-auto overflow-x-hidden min-h-0 overscroll-contain -webkit-overflow-scrolling-touch pt-safe pb-safe"
        >
          <div className={`mx-auto w-full transition-all duration-150 ${fitWidthClasses} py-14 px-1 sm:px-4`}>
            {pages.map((p) => (
              <div
                key={p.id}
                id={`page-${p.pageNumber}`}
                data-page={p.pageNumber}
                className="relative w-full bg-[var(--bg)] flex justify-center mb-1"
              >
                <img
                  src={p.imageUrl}
                  alt={`Page ${p.pageNumber}`}
                  loading={p.pageNumber <= startPage + 2 ? 'eager' : 'lazy'}
                  decoding="async"
                  className="w-full h-auto object-contain select-none max-h-[100dvh]"
                />
              </div>
            ))}

            {/* End of Chapter Section */}
            <div className="py-12 px-4 text-center max-w-lg mx-auto">
              <div className="p-6 bg-[var(--surface)] border-2 border-[var(--border)] shadow-[2px_2px_0_var(--border)]">
                <span className="font-mono text-xs text-[var(--text-primary)] font-bold uppercase tracking-wider">
                  ✓ CHAPTER {chapter.number} COMPLETED
                </span>
                <h3 className="font-heading font-black text-xl text-[var(--text-primary)] mt-2 mb-4">
                  READY FOR THE NEXT CHAPTER?
                </h3>
                {chapter.nextNumber != null ? (
                  <button
                    type="button"
                    onClick={() => goToChapter(chapter.nextNumber)}
                    className="w-full py-3 bg-[var(--accent)] text-[var(--accent-contrast)] hover:opacity-90 text-[var(--text-primary)] font-heading font-bold text-sm uppercase tracking-wider border-2 border-[var(--border)] shadow-[2px_2px_0_var(--border)] min-h-[44px]"
                  >
                    READ CHAPTER {chapter.nextNumber} →
                  </button>
                ) : (
                  <p className="font-mono text-xs text-[var(--text-muted)]">
                    You have caught up with the latest serialized chapter!
                  </p>
                )}
                <div className="mt-4 pt-4 border-t border-[var(--border)] flex justify-between">
                  <button
                    type="button"
                    disabled={chapter.previousNumber == null}
                    onClick={() => goToChapter(chapter.previousNumber)}
                    className="font-mono text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 touch-target"
                  >
                    ← PREV CH.
                  </button>
                  <Link
                    to={`/series/${encodeURIComponent(slug)}`}
                    className="font-mono text-xs text-[var(--accent)] hover:underline touch-target flex items-center"
                  >
                    DOSSIER
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* MODE B: SINGLE-PAGE MODE WITH 3-WAY TAP ZONES */
        <div
          onClick={handleSinglePageClick}
          className="relative flex-1 w-full h-full flex items-center justify-center overflow-hidden cursor-pointer"
        >
          {currentSinglePage && (
            <img
              key={currentSinglePage.id}
              src={currentSinglePage.imageUrl}
              alt={`Page ${currentPage}`}
              decoding="async"
              className="max-h-[100dvh] max-w-full object-contain select-none pointer-events-none"
            />
          )}

          {/* Transparent Tap Zones */}
          <div
            className="absolute left-0 top-0 bottom-0 w-[30%] z-20 cursor-w-resize"
            title="Tap Left: Previous Page (A / ←)"
          />
          <div
            className="absolute left-[30%] top-0 bottom-0 w-[40%] z-20 cursor-default"
            title="Tap Center: Show/Hide Controls (Space / H)"
          />
          <div
            className="absolute right-0 top-0 bottom-0 w-[30%] z-20 cursor-e-resize"
            title="Tap Right: Next Page (D / →)"
          />
        </div>
      )}

      {/* ====================================================================
          3. AUTO-HIDING FLOATING BOTTOM HUD WITH PAGE SLIDER
          ==================================================================== */}
      {showChrome && totalPages > 0 && (
        <div
          role="navigation"
          aria-label="Reader Pagination HUD"
          className="absolute bottom-4 inset-x-0 z-40 flex flex-col items-center justify-center px-4 pb-safe pointer-events-none transition-all duration-150"
        >
          <div className="pointer-events-auto flex flex-col sm:flex-row items-center gap-3 px-4 py-2.5 bg-[var(--surface)] border-2 border-[var(--border)] shadow-[2px_2px_0_var(--border)] font-mono text-xs max-w-md w-full">
            {/* Page Nav controls in single mode */}
            <div className="flex items-center justify-between w-full sm:w-auto gap-2">
              <button
                type="button"
                onClick={prevPage}
                disabled={currentPage <= 1 && chapter.previousNumber == null}
                className="px-2 py-1 bg-[var(--bg)] hover:bg-[var(--accent)] text-[var(--text-primary)] font-bold border border-[var(--border)] disabled:opacity-40 touch-target"
                title="Previous page"
              >
                ◀
              </button>

              <span className="font-bold text-[var(--text-primary)] shrink-0">
                PAGE <span className="text-[var(--accent)]">{currentPage}</span> / {totalPages}
              </span>

              <button
                type="button"
                onClick={nextPage}
                disabled={currentPage >= totalPages && chapter.nextNumber == null}
                className="px-2 py-1 bg-[var(--bg)] hover:bg-[var(--accent)] text-[var(--text-primary)] font-bold border border-[var(--border)] disabled:opacity-40 touch-target"
                title="Next page"
              >
                ▶
              </button>
            </div>

            {/* Page Slider Scrubber */}
            <div className="flex items-center gap-2 w-full flex-1">
              <input
                type="range"
                min="1"
                max={totalPages}
                value={currentPage}
                onChange={handleSliderChange}
                aria-label="Page slider scrubber"
                className="w-full accent-[var(--accent)] cursor-pointer bg-[var(--bg)] h-2 rounded-none border border-[var(--border)]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
