import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-border bg-bg-secondary">
      <div className="page-x mx-auto max-w-7xl py-10">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-lg text-sm font-extrabold text-white"
              style={{ background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))' }}
              aria-hidden="true"
            >
              M
            </span>
            <span className="font-display text-lg font-bold">
              <span className="gradient-text">Manga</span>Ocean
            </span>
          </div>

          {/* Links */}
          <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-text-muted">
            <Link to="/" className="transition hover:text-text-primary">Home</Link>
            <Link to="/search" className="transition hover:text-text-primary">Browse</Link>
            <Link to="/library" className="transition hover:text-text-primary">Library</Link>
          </nav>
        </div>

        <div className="mt-6 text-center text-xs text-text-muted sm:text-left">
          © {new Date().getFullYear()} MangaOcean. All rights reserved.
        </div>
      </div>
    </footer>
  )
}
