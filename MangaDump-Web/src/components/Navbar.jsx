import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext.jsx'
import { useTheme } from '../lib/ThemeContext.jsx'
import { CloseIcon, MenuIcon, MoonIcon, SearchIcon, SunIcon, UserIcon } from './Icons.jsx'

export default function Navbar() {
  const { user, loading, logout, isAdmin } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()
  const [q, setQ] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)

  // clear the box when we leave the search page
  useEffect(() => {
    if (location.pathname !== '/search') setQ('')
  }, [location.pathname])

  // close mobile menu on navigation
  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  const submitSearch = (e) => {
    e.preventDefault()
    const term = q.trim()
    navigate(term ? `/search?q=${encodeURIComponent(term)}` : '/search')
  }

  const navLinkClass = ({ isActive }) =>
    `relative px-1 py-1 text-sm font-medium transition ${
      isActive
        ? 'text-accent'
        : 'text-text-secondary hover:text-text-primary'
    }`

  const navLinkIndicator = ({ isActive }) =>
    isActive
      ? 'after:absolute after:-bottom-[13px] after:left-0 after:right-0 after:h-0.5 after:rounded-full after:bg-accent'
      : ''

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-border" style={{ background: 'var(--nav-bg)', backdropFilter: 'blur(16px) saturate(180%)' }}>
        <div className="page-x flex w-full items-center gap-4 py-2.5 sm:h-16 sm:py-0">
          {/* Logo */}
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2.5 font-display text-xl font-bold tracking-tight"
          >
            <span
              className="flex h-8 w-8 items-center justify-center rounded-lg text-sm font-extrabold text-white"
              style={{ background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))' }}
              aria-hidden="true"
            >
              M
            </span>
            <span className="hidden sm:inline">
              <span className="gradient-text">Manga</span>Ocean
            </span>
          </Link>

          {/* Desktop nav links */}
          <nav className="hidden items-center gap-6 sm:flex">
            <NavLink to="/" end className={(s) => `${navLinkClass(s)} ${navLinkIndicator(s)}`}>
              Home
            </NavLink>
            <NavLink to="/search" className={(s) => `${navLinkClass(s)} ${navLinkIndicator(s)}`}>
              Browse
            </NavLink>
            {user && (
              <NavLink to="/library" className={(s) => `${navLinkClass(s)} ${navLinkIndicator(s)}`}>
                Library
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={(s) => `${navLinkClass(s)} ${navLinkIndicator(s)}`}>
                Admin
              </NavLink>
            )}
          </nav>

          {/* Search box (desktop) */}
          <form onSubmit={submitSearch} className="hidden min-w-0 flex-1 sm:flex sm:justify-center" role="search">
            <label className="relative w-full max-w-md">
              <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                className="input !rounded-full !border-border-subtle !bg-bg-tertiary !py-2 !pl-10 !text-sm"
                placeholder="Search manga…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                aria-label="Search manga"
              />
            </label>
          </form>

          {/* Right side */}
          <div className="ml-auto flex shrink-0 items-center gap-2">
            {/* Theme toggle */}
            <button
              onClick={toggle}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-text-secondary transition hover:bg-bg-tertiary hover:text-text-primary"
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
            >
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>

            {loading ? null : user ? (
              <>
                <span className="hidden max-w-32 truncate text-sm text-text-secondary lg:inline">
                  {user.displayName || user.userName}
                </span>
                <button onClick={handleLogout} className="btn-quiet !py-2 !px-3.5 !text-xs">
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-quiet !py-2 !px-3.5 !text-xs hidden sm:inline-flex">
                  Log in
                </Link>
                <Link to="/register" className="btn-gradient !py-2 !px-4 !text-xs hidden sm:inline-flex">
                  Sign up
                </Link>
              </>
            )}

            {/* Mobile menu toggle */}
            <button
              onClick={() => setMobileOpen((o) => !o)}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-text-secondary transition hover:bg-bg-tertiary sm:hidden"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile slide-down menu */}
      {mobileOpen && (
        <div className="fixed inset-x-0 top-[57px] z-30 border-b border-border sm:hidden" style={{ background: 'var(--nav-bg)', backdropFilter: 'blur(16px)' }}>
          <div className="page-x space-y-1 py-4">
            {/* Mobile search */}
            <form onSubmit={submitSearch} className="mb-3" role="search">
              <label className="relative block">
                <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  className="input !pl-10"
                  placeholder="Search manga…"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  aria-label="Search manga"
                />
              </label>
            </form>

            <NavLink to="/" end className={navLinkClass} onClick={() => setMobileOpen(false)}>
              <span className="block py-2">Home</span>
            </NavLink>
            <NavLink to="/search" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              <span className="block py-2">Browse</span>
            </NavLink>
            {user && (
              <NavLink to="/library" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                <span className="block py-2">Library</span>
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                <span className="block py-2">Admin</span>
              </NavLink>
            )}

            {!loading && !user && (
              <div className="flex gap-2 pt-3 border-t border-border mt-2">
                <Link to="/login" className="btn-quiet flex-1 !text-xs" onClick={() => setMobileOpen(false)}>
                  Log in
                </Link>
                <Link to="/register" className="btn-gradient flex-1 !text-xs" onClick={() => setMobileOpen(false)}>
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
