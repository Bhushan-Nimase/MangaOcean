import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/AuthContext.jsx'
import TitleCard from '../components/TitleCard.jsx'
import Slider from '../components/Slider.jsx'
import TrendingHero from '../components/TrendingHero.jsx'
import { ChevronIcon } from '../components/Icons.jsx'

function Section({ title, to, children }) {
  return (
    <section>
      <div className="mb-4 flex items-end justify-between gap-3">
        <h2 className="section-title">{title}</h2>
        {to && (
          <Link to={to} className="inline-flex items-center gap-0.5 text-sm text-mute hover:text-accent">
            View all <ChevronIcon width={14} height={14} />
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}

function Loading() {
  return (
    <div className="space-y-10" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-48 sm:h-64" />
      <div className="poster-grid">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="skeleton aspect-[2/3]" />
        ))}
      </div>
    </div>
  )
}

export default function Home() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [follows, setFollows] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    api.mdx
      .home()
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [])

  // Members: their follows, new chapters first
  useEffect(() => {
    if (!user) {
      setFollows(null)
      return
    }
    let cancelled = false
    api.mdx
      .library({ tab: 'following', page: 1, pageSize: 20 })
      .then((r) => !cancelled && setFollows(r))
      .catch(() => !cancelled && setFollows(null))
    return () => {
      cancelled = true
    }
  }, [user?.id])

  if (error) return <p className="notice-err">{error}</p>
  if (!data) return <Loading />

  return (
    <div className="space-y-10 sm:space-y-12">
      <TrendingHero items={data.trending} />

      {follows && follows.items.length > 0 && (
        <Section title="Your follows" to="/library">
          <Slider label="Your followed titles">
            {follows.items.map(({ title, hasNew, lastChapterNumber }) => (
              <TitleCard key={title.id} t={title} isNew={hasNew}>
                <p className="mt-1 truncate text-xs text-mute">
                  {lastChapterNumber ? `Read to Ch. ${lastChapterNumber}` : 'Not started'}
                </p>
              </TitleCard>
            ))}
          </Slider>
        </Section>
      )}

      <Section title="Latest updates" to="/browse?sort=latest">
        <div className="poster-grid">
          {data.latest.map((t) => (
            <TitleCard key={t.id} t={t} />
          ))}
        </div>
      </Section>

      <Section title="New titles" to="/browse?sort=new">
        {data.new.length === 0 ? (
          <p className="text-sm text-mute">No new titles yet.</p>
        ) : (
          <Slider label="New titles">
            {data.new.map((t) => (
              <TitleCard key={t.id} t={t} />
            ))}
          </Slider>
        )}
      </Section>
    </div>
  )
}
