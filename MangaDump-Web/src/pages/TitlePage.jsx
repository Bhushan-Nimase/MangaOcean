import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/AuthContext.jsx'
import { timeAgo } from '../lib/format.js'
import { LANG } from '../components/TitleCard.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { BookmarkIcon, CheckIcon, HeartIcon, PlayIcon } from '../components/Icons.jsx'

const PAGE_SIZE = 50
const NO_STATE = {
  isFollowing: false,
  isLiked: false,
  lastChapterId: null,
  lastChapterNumber: null,
  lastPage: null,
  hasNew: false,
}

export default function TitlePage() {
  const { id } = useParams()
  const { user } = useAuth()

  const [t, setT] = useState(null)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(false)
  const [me, setMe] = useState(NO_STATE) // my follow / like / reading position
  const [actionError, setActionError] = useState('')
  const [chapters, setChapters] = useState(null)
  const [chapterPage, setChapterPage] = useState(1)
  const [chapterError, setChapterError] = useState('')

  useEffect(() => {
    let cancelled = false
    setT(null)
    setError('')
    setExpanded(false)
    setChapterPage(1)
    api.mdx
      .title(id)
      .then((d) => !cancelled && setT(d))
      .catch((e) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [id])

  // My state for this title. Opening the page also clears the "new chapter" badge afterwards.
  useEffect(() => {
    if (!user) {
      setMe(NO_STATE)
      return
    }
    let cancelled = false
    api.mdx
      .me(id)
      .then((s) => {
        if (cancelled) return null
        setMe(s)
        return api.mdx.seen(id)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [id, user?.id])

  useEffect(() => {
    let cancelled = false
    setChapterError('')
    api.mdx
      .chapters(id, chapterPage, PAGE_SIZE)
      .then((r) => !cancelled && setChapters(r))
      .catch((e) => !cancelled && setChapterError(e.message))
    return () => {
      cancelled = true
    }
  }, [id, chapterPage])

  const toggle = async (kind) => {
    if (!user) return
    setActionError('')
    const before = me
    const value = kind === 'follow' ? !me.isFollowing : !me.isLiked
    setMe({ ...me, ...(kind === 'follow' ? { isFollowing: value } : { isLiked: value }) })
    try {
      setMe(kind === 'follow' ? await api.mdx.follow(id, value) : await api.mdx.like(id, value))
    } catch (e) {
      setMe(before)
      setActionError(e.message)
    }
  }

  if (error) return <p className="py-20 text-center text-mute">{error}</p>
  if (!t) return <p className="py-20 text-center text-mute">Loading…</p>

  const newest = chapterPage === 1 ? chapters?.items?.[0] : null
  const lastRead = me.lastChapterNumber != null ? parseFloat(me.lastChapterNumber) : null
  const longDescription = (t.description?.length ?? 0) > 280

  return (
    <div className="space-y-10">
      <div className="flex flex-col gap-6 sm:flex-row sm:gap-8">
        <div className="aspect-[2/3] w-44 shrink-0 self-start overflow-hidden rounded-lg border border-line bg-sunk sm:w-56 lg:w-64">
          {t.cover && <img src={`${t.cover}?size=512`} alt={t.title} className="h-full w-full object-cover" />}
        </div>

        <div className="min-w-0 flex-1 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {LANG[t.origin] && <span className="chip !cursor-default">{LANG[t.origin]}</span>}
            {t.status && <StatusBadge status={t.status} />}
            {me.hasNew && <span className="chip-on">New chapter</span>}
            {t.year && <span className="text-sm text-mute">{t.year}</span>}
          </div>

          <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">{t.title}</h1>

          {(t.author || t.artist) && (
            <p className="text-sm text-mute">
              {[t.author, t.artist && t.artist !== t.author ? t.artist : null].filter(Boolean).join(' · ')}
            </p>
          )}

          {t.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {t.tags.map((tag) => (
                <span key={tag} className="chip !cursor-default">
                  {tag}
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {user && me.lastChapterId ? (
              <Link to={`/read/${me.lastChapterId}?page=${me.lastPage ?? 1}`} className="btn">
                <PlayIcon width={14} height={14} />
                Continue · Ch. {me.lastChapterNumber ?? '—'}
                {me.lastPage > 1 ? ` · p.${me.lastPage}` : ''}
              </Link>
            ) : (
              newest && (
                <Link to={`/read/${newest.id}`} className="btn">
                  <PlayIcon width={14} height={14} />
                  Read latest · {newest.number ? `Ch. ${newest.number}` : 'Oneshot'}
                </Link>
              )
            )}

            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => toggle('follow')}
                  className={me.isFollowing ? 'btn-quiet !border-accent !text-accent' : 'btn-quiet'}
                  aria-pressed={me.isFollowing}
                >
                  <BookmarkIcon filled={me.isFollowing} />
                  {me.isFollowing ? 'Following' : 'Follow'}
                </button>
                <button
                  type="button"
                  onClick={() => toggle('like')}
                  className={me.isLiked ? 'btn-quiet !border-accent !text-accent' : 'btn-quiet'}
                  aria-pressed={me.isLiked}
                >
                  <HeartIcon filled={me.isLiked} />
                  {me.isLiked ? 'Liked' : 'Like'}
                </button>
              </>
            ) : (
              <Link to="/login" className="text-sm text-accent hover:underline">
                Log in to follow and save your place
              </Link>
            )}
          </div>

          {actionError && <p className="notice-err">{actionError}</p>}

          {t.description && (
            <div className="max-w-3xl">
              <p className={`whitespace-pre-line text-[15px] leading-relaxed ${expanded ? '' : 'line-clamp-4'}`}>
                {t.description}
              </p>
              {longDescription && (
                <button onClick={() => setExpanded((v) => !v)} className="mt-1 text-sm text-accent hover:underline">
                  {expanded ? 'Show less' : 'Show more'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <section>
        <h2 className="section-title mb-3">
          Chapters{chapters ? ` (${chapters.totalCount.toLocaleString()})` : ''}
        </h2>

        {chapterError && <p className="notice-err mb-3">{chapterError}</p>}

        {!chapters ? (
          <p className="text-mute">Loading chapters…</p>
        ) : chapters.items.length === 0 ? (
          <p className="card p-6 text-center text-mute">No readable English chapters yet.</p>
        ) : (
          <ul className="card divide-y divide-line overflow-hidden">
            {chapters.items.map((c) => {
              const n = c.number != null ? parseFloat(c.number) : null
              const current = user && c.id === me.lastChapterId
              const read = user && !current && lastRead != null && n != null && n < lastRead
              return (
                <li key={c.id}>
                  <Link
                    to={`/read/${c.id}`}
                    className={`flex items-center justify-between gap-3 px-4 py-3 text-sm transition hover:bg-sunk ${
                      read ? 'text-mute' : ''
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {read && <CheckIcon width={14} height={14} className="shrink-0 text-sage" />}
                      <span className="truncate">
                        <span className="font-medium">{c.number ? `Chapter ${c.number}` : 'Oneshot'}</span>
                        {c.title && <span className="text-mute"> — {c.title}</span>}
                      </span>
                      {current && (
                        <span className="shrink-0 rounded bg-accent-soft px-1.5 py-0.5 text-[11px] font-medium text-accent">
                          Reading · p.{me.lastPage}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 text-xs text-mute">
                      {c.pages} pages{c.publishedAt ? ` · ${timeAgo(c.publishedAt)}` : ''}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}

        {chapters && chapters.totalPages > 1 && (
          <nav className="mt-4 flex items-center justify-center gap-3" aria-label="Chapter pages">
            <button className="btn-quiet" disabled={chapterPage <= 1} onClick={() => setChapterPage((p) => p - 1)}>
              Newer
            </button>
            <span className="text-sm text-mute">
              Page {chapters.page} of {chapters.totalPages}
            </span>
            <button
              className="btn-quiet"
              disabled={chapterPage >= chapters.totalPages}
              onClick={() => setChapterPage((p) => p + 1)}
            >
              Older
            </button>
          </nav>
        )}

        <p className="mt-6 text-xs text-mute">
          Titles, chapters and images are provided by MangaDex.{' '}
          <a
            href={`https://mangadex.org/title/${t.id}`}
            target="_blank"
            rel="noreferrer"
            className="text-accent hover:underline"
          >
            View on MangaDex
          </a>
        </p>
      </section>
    </div>
  )
}
