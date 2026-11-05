import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="mt-10 border-t border-line pb-24 md:pb-0">
      <div className="wrap flex flex-col items-center justify-between gap-2 py-6 text-sm text-mute sm:flex-row">
        <p>
          <span className="font-semibold text-ink">
            Manga<span className="text-accent">Ocean</span>
          </span>{' '}
          · Read, follow and pick up where you left off.
        </p>
        <nav className="flex gap-4" aria-label="Footer">
          <Link to="/" className="hover:text-ink">
            Home
          </Link>
          <Link to="/browse" className="hover:text-ink">
            Browse
          </Link>
          <Link to="/library" className="hover:text-ink">
            Library
          </Link>
        </nav>
      </div>
    </footer>
  )
}
