import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import TitleCard from '../components/TitleCard.jsx'
import { SearchIcon } from '../components/Icons.jsx'

const LANGS = [
  ['', 'All'],
  ['ja', 'Manga'],
  ['ko', 'Manhwa'],
  ['zh', 'Manhua'],
]
const STATUSES = [
  ['', 'Any status'],
  ['ongoing', 'Ongoing'],
  ['completed', 'Completed'],
  ['hiatus', 'Hiatus'],
  ['cancelled', 'Cancelled'],
]
const SORTS = [
  ['followedCount', 'Most followed'],
  ['latest', 'Latest updates'],
  ['new', 'Newly added'],
  ['title', 'Title A–Z'],
]

export default function Browse() {
  const [params] = useSearchParams()
  const [q, setQ] = useState('')
  const [debounced, setDebounced] = useState('')
  const [lang, setLang] = useState('')
  const [status, setStatus] = useState('')
  const [sort, setSort] = useState('followedCount')
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  // Navbar search and home-page links set the URL, so follow it
  useEffect(() => {
    const term = params.get('search') ?? params.get('q') ?? ''
    setQ(term)
    setDebounced(term.trim())
    setLang(params.get('lang') ?? '')
    setSort(params.get('sort') ?? 'followedCount')
    setPage(1)
  }, [params])

  // wait for typing to pause before querying
  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(q.trim())
      setPage(1)
    }, 350)
    return () => clearTimeout(t)
  }, [q])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    api.mdx
      .titles({ q: debounced, lang, status, sort, page, pageSize: 36 })
      .then((r) => !cancelled && setResult(r))
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [debounced, lang, status, sort, page])

  const pick = (setter) => (e) => {
    setter(e.target.value)
    setPage(1)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">Browse</h1>
        {result && (
          <p className="text-sm text-mute">
            {result.totalCount.toLocaleString()} titles{debounced ? ` matching “${debounced}”` : ''}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative lg:max-w-md lg:flex-1">
          <SearchIcon width={16} height={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
          <input
            type="search"
            className="input !pl-9"
            placeholder="Search titles"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search titles"
          />
        </label>

        <div className="no-scrollbar flex gap-2 overflow-x-auto" role="group" aria-label="Language">
          {LANGS.map(([value, label]) => (
            <button
              key={value || 'all'}
              type="button"
              onClick={() => {
                setLang(value)
                setPage(1)
              }}
              className={`chip ${lang === value ? 'chip-on' : ''}`}
              aria-pressed={lang === value}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex gap-2 lg:ml-auto">
          <select className="input !w-auto" value={status} onChange={pick(setStatus)} aria-label="Status">
            {STATUSES.map(([value, label]) => (
              <option key={value || 'any'} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select className="input !w-auto" value={sort} onChange={pick(setSort)} aria-label="Sort">
            {SORTS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <p className="notice-err">{error}</p>}

      {loading && !result ? (
        <p className="py-20 text-center text-mute">Loading…</p>
      ) : result?.items.length === 0 ? (
        <p className="py-20 text-center text-mute">Nothing matches. Try another search or filter.</p>
      ) : (
        <div className={`poster-grid transition-opacity ${loading ? 'opacity-60' : ''}`}>
          {result?.items.map((t) => (
            <TitleCard key={t.id} t={t} />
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
