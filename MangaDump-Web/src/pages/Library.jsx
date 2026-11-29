import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api.js'
import { timeAgo } from '../lib/format.js'
import SkeletonCard from '../components/ui/SkeletonCard.jsx'
import Button from '../components/ui/Button.jsx'
import SpineChip from '../components/ui/SpineChip.jsx'

const TABS = [
  { id: 'history', label: 'READING' },
  { id: 'following', label: 'BOOKMARKED' },
  { id: 'completed', label: 'COMPLETED' },
]

export default function Library() {
  const [activeTab, setActiveTab] = useState('history')
  const [page, setPage] = useState(1)
  const [items, setItems] = useState([])
  const [totalCount, setTotalCount] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')

    // Fetch tab list from API
    // The backend /api/library accepts tab=following|liked|history
    const apiTab = activeTab === 'completed' ? 'following' : activeTab

    api.library
      .list({ tab: apiTab, page, pageSize: 24 })
      .then((res) => {
        if (cancelled) return
        let list = res.items || []
        // If tab is 'completed', filter completed manga or 0 unread
        if (activeTab === 'completed') {
          list = list.filter((item) => item.status === 'Completed' || item.unreadCount === 0)
        }
        setItems(list)
        setTotalCount(res.totalCount || list.length)
        setTotalPages(res.totalPages || 1)
        setLoading(false)
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Failed to load library items.')
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [activeTab, page])

  const handleTabSwitch = (tabId) => {
    setActiveTab(tabId)
    setPage(1)
  }

  return (
    <div className="w-full flex flex-col gap-6 select-none">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b-2 border-[var(--border)]">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 bg-[var(--accent)] text-[var(--accent-contrast)] border border-[var(--border)] shadow-[1px_1px_0_var(--border)]" />
            <h1 className="font-heading font-black text-2xl sm:text-3xl uppercase tracking-tight text-[var(--text-primary)]">
              PERSONAL ARCHIVE
            </h1>
          </div>
          <p className="font-mono text-xs text-[var(--text-muted)] mt-1">
            {loading ? 'SYNCING USER PLATES...' : `${items.length} TITLES IN VIEW`}
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-[var(--surface)] border-2 border-[var(--border)] shadow-[1px_1px_0_var(--border)]">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleTabSwitch(t.id)}
              className={`px-3 py-1.5 font-heading font-bold text-xs uppercase tracking-wider border-2 transition-all touch-target ${
                activeTab === t.id
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)] text-[var(--text-primary)] border-[var(--border)] shadow-[1px_1px_0_var(--border)]'
                  : 'text-[var(--text-muted)] border-transparent hover:text-[var(--text-primary)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Manga Grid with Progress Bars */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-5">
        {loading ? (
          <SkeletonCard count={6} />
        ) : error ? (
          <div className="col-span-full py-16 text-center bg-[var(--surface)] border-2 border-[var(--accent)] p-6">
            <p className="font-sans text-xs text-[var(--accent)] mb-2">{error}</p>
            <Button variant="primary" size="sm" onClick={() => setPage(1)}>
              RETRY
            </Button>
          </div>
        ) : items.length > 0 ? (
          items.map((item) => {
            const resumeCh = item.lastChapterNumber ?? item.firstChapterNumber ?? 1
            const relativeRead = item.lastReadAt ? timeAgo(item.lastReadAt) : null

            // Estimated read progress (chapters read vs total remaining)
            const readCount = item.lastChapterNumber ? Number(item.lastChapterNumber) : 0
            const totalRemaining = item.unreadCount || 0
            const estimatedTotal = Math.max(readCount + totalRemaining, 1)
            const progressPercent = Math.min(Math.round((readCount / estimatedTotal) * 100), 100)

            return (
              <article
                key={item.mangaId}
                className="print-card-interactive flex flex-col h-full overflow-hidden"
              >
                {/* Cover (2:3 Aspect Ratio) */}
                <Link
                  to={`/series/${encodeURIComponent(item.slug)}`}
                  className="relative aspect-[2/3] w-full bg-[var(--bg)] border-b-2 border-[var(--border)] overflow-hidden block"
                >
                  {item.coverImageUrl ? (
                    <img
                      src={item.coverImageUrl}
                      alt={item.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-mono text-xs text-[var(--text-muted)]">
                      INK
                    </div>
                  )}

                  <div className="absolute top-2 right-2">
                    <SpineChip status={item.status} />
                  </div>

                  {item.lastChapterNumber !== null && (
                    <div className="absolute bottom-2 left-2">
                      <span className="px-2 py-0.5 bg-black/90 text-[var(--text-primary)] font-mono text-[10px] font-bold border border-[var(--border)] shadow-[1px_1px_0_var(--border)]">
                        CH. {item.lastChapterNumber}
                      </span>
                    </div>
                  )}
                </Link>

                {/* Progress Bar Strip */}
                <div className="w-full bg-[var(--bg)] border-b border-[var(--border)] h-2 overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent)] text-[var(--accent-contrast)] transition-all duration-300"
                    style={{ width: `${progressPercent || 10}%` }}
                    title={`${progressPercent}% completed`}
                  />
                </div>

                {/* Info & Resume Action */}
                <div className="p-3 flex flex-col justify-between flex-1 bg-[var(--surface)]">
                  <div>
                    <h3 className="font-heading font-bold text-xs sm:text-sm text-[var(--text-primary)] truncate hover:text-[var(--accent)]">
                      <Link to={`/series/${encodeURIComponent(item.slug)}`}>
                        {item.title}
                      </Link>
                    </h3>
                    <p className="font-mono text-[10px] text-[var(--text-muted)] mt-1">
                      {relativeRead ? `Read ${relativeRead}` : `${progressPercent}% Progress`}
                    </p>
                  </div>

                  <Link
                    to={`/series/${encodeURIComponent(item.slug)}/chapter/${resumeCh}`}
                    className="mt-3 w-full py-1.5 bg-[var(--bg)] hover:bg-[var(--accent)] text-[var(--text-primary)] font-heading font-bold text-[11px] uppercase tracking-wider text-center border-2 border-[var(--border)] shadow-[1px_1px_0_var(--border)] transition-colors touch-target flex items-center justify-center"
                  >
                    RESUME CH. {resumeCh} →
                  </Link>
                </div>
              </article>
            )
          })
        ) : (
          <div className="col-span-full py-20 text-center bg-[var(--surface)] border-2 border-[var(--border)] p-8">
            <p className="font-heading font-black text-lg text-[var(--text-primary)] uppercase">
              YOUR {activeTab.toUpperCase()} SHELF IS EMPTY
            </p>
            <p className="font-sans text-xs text-[var(--text-muted)] mt-1 mb-4">
              Explore the catalog to bookmark or begin reading your favorite serializations.
            </p>
            <Link to="/browse" className="btn-ink-primary">
              EXPLORE CATALOG
            </Link>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-8">
          <Button
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            ← PREV
          </Button>
          <span className="font-mono text-xs text-[var(--text-muted)]">
            PAGE {page} OF {totalPages}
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
  )
}
