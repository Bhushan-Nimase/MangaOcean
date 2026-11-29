import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import TitleCard from '../components/TitleCard.jsx'

const TABS = [
  ['following', 'Following'],
  ['liked', 'Liked'],
  ['history', 'History'],
]

const EMPTY = {
  following: 'Nothing followed yet. Open a title and press Follow to keep it here.',
  liked: 'Nothing liked yet. Tap Like on a title you enjoy.',
  history: 'Titles you read will show up here, with where you stopped.',
}

export default function Library() {
  const [tab, setTab] = useState('following')
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    api.mdx
      .library({ tab, page, pageSize: 24 })
      .then((r) => !cancelled && setResult(r))
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [tab, page])

  const switchTab = (key) => {
    setTab(key)
    setPage(1)
    setResult(null)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">Your library</h1>
        <p className="text-sm text-mute">
          {tab === 'following' ? 'Titles with new chapters are listed first.' : 'Pick up where you left off.'}
        </p>
      </div>

      <div className="flex gap-6 border-b border-line" role="tablist">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => switchTab(key)}
            className={`-mb-px border-b-2 pb-2 text-sm transition ${
              tab === key ? 'border-accent font-semibold text-ink' : 'border-transparent text-mute hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <p className="notice-err">{error}</p>}

      {loading && !result ? (
        <p className="py-20 text-center text-mute">Loading…</p>
      ) : result?.items.length === 0 ? (
        <div className="py-16 text-center">
          <p className="mx-auto max-w-sm text-mute">{EMPTY[tab]}</p>
          <Link to="/browse" className="btn mt-5">
            Browse titles
          </Link>
        </div>
      ) : (
        <div className={`poster-grid transition-opacity ${loading ? 'opacity-60' : ''}`}>
          {result?.items.map(({ title, hasNew, lastChapterId, lastChapterNumber, lastPage }) => (
            <TitleCard key={title.id} t={title} isNew={hasNew}>
              {lastChapterId ? (
                <Link
                  to={`/read/${lastChapterId}?page=${lastPage ?? 1}`}
                  className="btn-quiet mt-2 w-full !px-2 !py-1.5 text-xs"
                >
                  Continue · Ch. {lastChapterNumber}
                  {lastPage > 1 ? ` · p.${lastPage}` : ''}
                </Link>
              ) : (
                <Link to={`/title/${title.id}`} className="btn-quiet mt-2 w-full !px-2 !py-1.5 text-xs">
                  Start reading
                </Link>
              )}
            </TitleCard>
          ))}
        </div>
      )}

      {result && result.totalPages > 1 && (
        <nav className="flex items-center justify-center gap-3" aria-label="Pages">
          <button className="btn-quiet" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </button>
          <span className="text-sm text-mute">
            Page {result.page} of {result.totalPages}
          </span>
          <button className="btn-quiet" disabled={page >= result.totalPages} onClick={() => setPage((p) => p + 1)}>
            Next
          </button>
        </nav>
      )}
    </div>
  )
}
