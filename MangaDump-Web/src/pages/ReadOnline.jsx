import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/AuthContext.jsx'

export default function ReadOnline() {
  const { chapterId } = useParams()
  const [search] = useSearchParams()
  const startPage = Math.max(1, Number(search.get('page')) || 1)
  const navigate = useNavigate()
  const { user } = useAuth()

  const [quality, setQuality] = useState('data')
  const [ch, setCh] = useState(null)
  const [error, setError] = useState('')
  const [page, setPage] = useState(startPage)

  // load the chapter
  useEffect(() => {
    let cancelled = false
    setCh(null)
    setError('')
    api.mdx
      .reader(chapterId, quality)
      .then((r) => !cancelled && setCh(r))
      .catch((e) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [chapterId, quality])

  // open where the user stopped (or at the top)
  useEffect(() => {
    if (!ch) return
    setPage(startPage)
    if (startPage <= 1) {
      window.scrollTo(0, 0)
      return
    }
    const t = setTimeout(
      () => document.querySelector(`img[data-page="${startPage}"]`)?.scrollIntoView({ block: 'start' }),
      400,
    )
    return () => clearTimeout(t)
  }, [ch, startPage])

  // save progress for members: once on open, then after scrolling settles
  useEffect(() => {
    if (!ch || !user || ch.pages.length === 0) return

    const save = (p) =>
      api.mdx
        .progress(ch.mangaId, { chapterId: ch.id, chapterNumber: ch.number, page: p })
        .catch(() => {})

    save(startPage)

    let timer
    let frame
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        // the last page whose top has reached the middle of the screen is the one being read
        let current = 1
        for (const img of document.querySelectorAll('img[data-page]')) {
          if (img.getBoundingClientRect().top > window.innerHeight * 0.5) break
          current = Number(img.dataset.page)
        }
        setPage(current)
        clearTimeout(timer)
        timer = setTimeout(() => save(current), 1500)
      })
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      clearTimeout(timer)
      cancelAnimationFrame(frame)
    }
  }, [ch, user, startPage])

  // ← and → turn chapters (ignored while typing or choosing)
  useEffect(() => {
    const onKey = (e) => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return
      if (e.key === 'ArrowRight' && ch?.nextId) navigate(`/read/${ch.nextId}`)
      if (e.key === 'ArrowLeft' && ch?.prevId) navigate(`/read/${ch.prevId}`)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ch, navigate])

  if (error) {
    return (
      <div className="mx-auto max-w-md space-y-4 p-8 text-center">
        <p className="notice-err">{error}</p>
        <Link to="/browse" className="btn-quiet">
          Back to browse
        </Link>
      </div>
    )
  }

  if (!ch) return <p className="py-20 text-center text-mute">Loading chapter…</p>

  const bar = (
    <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
      <button className="btn-quiet" disabled={!ch.prevId} onClick={() => navigate(`/read/${ch.prevId}`)}>
        ← Prev
      </button>

      <Link to={`/title/${ch.mangaId}`} className="min-w-0 truncate text-center hover:text-accent">
        <span className="font-semibold">{ch.mangaTitle ?? 'Back to title'}</span>
        <span className="text-mute"> · {ch.number ? `Ch. ${ch.number}` : 'Oneshot'}</span>
      </Link>

      <div className="flex items-center gap-2">
        <select
          className="input !w-auto !py-1.5"
          value={quality}
          onChange={(e) => setQuality(e.target.value)}
          aria-label="Image quality"
        >
          <option value="data">High quality</option>
          <option value="data-saver">Data saver</option>
        </select>
        <button className="btn-quiet" disabled={!ch.nextId} onClick={() => navigate(`/read/${ch.nextId}`)}>
          Next →
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-dvh bg-paper">
      <div className="mx-auto w-full max-w-3xl px-2 sm:px-0">
        <div className="sticky top-0 z-10 border-b border-line bg-paper/95 px-1 backdrop-blur">{bar}</div>

        {ch.pages.length === 0 ? (
          <div className="card my-10 space-y-3 p-6 text-center">
            <p>This chapter can't be read here right now.</p>
            <a href={`https://mangadex.org/chapter/${ch.id}`} target="_blank" rel="noreferrer" className="btn inline-flex">
              Open on MangaDex
            </a>
          </div>
        ) : (
          <div className="flex flex-col items-center py-4">
            {ch.pages.map((src, i) => (
              <img
                key={src}
                src={src}
                data-page={i + 1}
                alt={`Page ${i + 1}`}
                loading={i + 1 <= startPage + 2 ? 'eager' : 'lazy'}
                decoding="async"
                className="w-full"
              />
            ))}
          </div>
        )}

        <div className="space-y-4 pb-16">
          {ch.nextId && (
            <button className="btn w-full" onClick={() => navigate(`/read/${ch.nextId}`)}>
              Next chapter →
            </button>
          )}
          <div className="border-t border-line">{bar}</div>
          <p className="text-center text-xs text-mute">
            Pages provided by MangaDex.{' '}
            <a
              href={`https://mangadex.org/chapter/${ch.id}`}
              target="_blank"
              rel="noreferrer"
              className="text-accent hover:underline"
            >
              Open on MangaDex
            </a>
          </p>
        </div>
      </div>

      {ch.pages.length > 0 && (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex justify-center">
          <span className="rounded-full border border-line bg-card/95 px-4 py-1.5 text-xs font-medium shadow-sm">
            Page {page} / {ch.pages.length}
          </span>
        </div>
      )}
    </div>
  )
}
