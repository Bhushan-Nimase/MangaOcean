import { Link } from 'react-router-dom'
import { compactNumber, timeAgo } from '../lib/format.js'
import { BookmarkIcon } from './Icons.jsx'

/**
 * Cover card: cover on top, title under it, newest chapter below that.
 * rank     -> small number badge (used in "Popular")
 * subtitle -> grey line used instead of the chapter strip (Library shows progress here)
 * badge    -> extra overlay on the cover
 * children -> anything under the card (Library's Continue button)
 */
export default function MangaCard({ manga, rank, subtitle, badge, children }) {
  const latest = manga.latestChapterNumber
  const followers = manga.followerCount

  return (
    <div className="min-w-0">
      <Link to={`/manga/${manga.slug}`} className="group block" title={manga.title}>
        <div className="relative aspect-[2/3] overflow-hidden rounded-md border border-line bg-sunk">
          {manga.coverImageUrl ? (
            <img
              src={manga.coverImageUrl}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition duration-200 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full items-center justify-center p-3 text-center text-sm font-medium text-mute">
              {manga.title}
            </div>
          )}

          {rank != null && (
            <span className="absolute left-0 top-0 rounded-br-md bg-accent px-2 py-0.5 text-xs font-bold text-accent-ink">
              {rank}
            </span>
          )}
          {rank == null && typeof followers === 'number' && followers > 0 && (
            <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded bg-black/70 px-1.5 py-0.5 text-[11px] font-medium text-white">
              <BookmarkIcon width={11} height={11} filled />
              {compactNumber(followers)}
            </span>
          )}
          {badge}
        </div>
        <h3 className="mt-2 line-clamp-2 text-sm font-medium leading-snug group-hover:text-accent">{manga.title}</h3>
      </Link>

      {subtitle ? (
        <p className="mt-1 text-xs text-mute">{subtitle}</p>
      ) : (
        latest != null && (
          <Link
            to={`/manga/${manga.slug}/chapter/${latest}`}
            className="mt-1 flex items-center gap-2 text-xs text-mute hover:text-accent"
          >
            <span className="font-semibold text-ink">Ch. {latest}</span>
            <span className="truncate">{timeAgo(manga.latestChapterAt)}</span>
          </Link>
        )
      )}
      {children}
    </div>
  )
}
