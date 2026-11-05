import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../lib/AuthContext.jsx'
import { useTheme } from '../../lib/ThemeContext.jsx'
import { MoonIcon, SearchIcon, SunIcon } from '../Icons.jsx'

export default function Navbar() {
  const { user, loading, logout, isAdmin } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()
  const [q, setQ] = useState('')
  const [searchOpen, setSearchOpen] = useState(false) // phones only

  // keep the box in step with the URL (?search=...) and clear it elsewhere
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    setQ(location.pathname.startsWith('/browse') ? (params.get('search') ?? params.get('q') ?? '') : '')
    setSearchOpen(false)
  }, [location.pathname, location.search])

  const submit = (e) => {
    e.preventDefault()
    const term = q.trim()
    navigate(term ? `/browse?search=${encodeURIComponent(term)}` : '/browse')
  }

  const link = ({ isActive }) =>
    `rounded-md px-3 py-1.5 text-sm transition ${
      isActive ? 'bg-sunk font-semibold text-ink' : 'text-mute hover:bg-sunk hover:text-ink'
    }`

  const searchBox = (autoFocus) => (
    <form onSubmit={submit} role="search" className="relative w-full">
      <SearchIcon width={16} height={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search manga…"
        aria-label="Search manga"
        autoFocus={autoFocus}
        className="input !bg-sunk !py-2 !pl-9 border-transparent"
      />
    </form>
  )

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur">
      <div className="wrap flex h-14 items-center gap-3 lg:gap-5">
        <Link to="/" className="shrink-0 text-xl font-extrabold tracking-tight" aria-label="MangaOcean home">
          Manga<span className="text-accent">Ocean</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          <NavLink to="/" end className={link}>
            Home
          </NavLink>
          <NavLink to="/browse" className={link}>
            Browse
          </NavLink>
          {user && (
            <NavLink to="/library" className={link}>
              Library
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={link}>
              Admin
            </NavLink>
          )}
        </nav>

        <div className="mx-auto hidden w-full max-w-md sm:block">{searchBox(false)}</div>

        <div className="ml-auto flex shrink-0 items-center gap-2 sm:ml-0">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            className="btn-quiet !px-2.5 sm:hidden"
            aria-label="Search"
          >
            <SearchIcon />
          </button>

          <button
            type="button"
            onClick={toggle}
            className="btn-quiet !px-2.5"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>

          {loading ? null : user ? (
            <>
              <Link to="/library" className="hidden max-w-32 truncate text-sm text-mute hover:text-ink lg:block">
                {user.displayName || user.userName}
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await logout()
                  navigate('/')
                }}
                className="btn-quiet hidden md:inline-flex"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-quiet hidden md:inline-flex">
                Log in
              </Link>
              <Link to="/register" className="btn hidden md:inline-flex">
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>

      {searchOpen && <div className="wrap pb-3 sm:hidden">{searchBox(true)}</div>}
    </header>
  )
}
