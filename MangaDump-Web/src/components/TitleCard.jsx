import { Link } from 'react-router-dom'
import { timeAgo } from '../lib/format.js'

export const LANG = { ja: 'Manga', ko: 'Manhwa', zh: 'Manhua', 'zh-hk': 'Manhua' }

/**
 * One title in a grid or row, from MangaDex through our API.
 * rank   -> number badge (trending)
 * isNew  -> "New" badge (a followed title has a chapter you haven't seen)
 * children -> replaces the default "Ch. X · time" line (library progress)
 */
export default function TitleCard({ t, size = 256, rank, isNew = false, children }) {
  return (
    <div className="min-w-0">
      <Link to={`/title/${t.id}`} className="group block" title={t.title}>
        <div className="relative aspect-[2/3] overflow-hidden rounded-md border border-line bg-sunk">
          {t.cover ? (
            <img
              src={`${t.cover}?size=${size}`}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition duration-200 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full items-center justify-center p-3 text-center text-sm font-medium text-mute">
              {t.title}
            </div>
          )}

          {rank != null && (
            <span className="absolute left-0 top-0 rounded-br-md bg-accent px-2 py-0.5 text-xs font-bold text-accent-ink">
              {rank}
            </span>
          )}
          {isNew && (
            <span className="absolute right-0 top-0 rounded-bl-md bg-accent px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent-ink">
              New
            </span>
          )}
          {LANG[t.origin] && (
            <span className="absolute bottom-1.5 left-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
              {LANG[t.origin]}
            </span>
          )}
        </div>
        <h3 className="mt-2 line-clamp-2 text-sm font-medium leading-snug group-hover:text-accent">{t.title}</h3>
      </Link>

      {children ? (
        children
      ) : t.lastChapter ? (
        <p className="mt-1 truncate text-xs text-mute">
          <span className="font-semibold text-ink">Ch. {t.lastChapter}</span>
          {t.updatedAt ? ` · ${timeAgo(t.updatedAt)}` : ''}
        </p>
      ) : null}
    </div>
  )
}
