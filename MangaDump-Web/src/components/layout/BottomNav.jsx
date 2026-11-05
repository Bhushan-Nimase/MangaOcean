import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../lib/AuthContext.jsx'
import { GridIcon, HomeIcon, LibraryIcon, UserIcon } from '../Icons.jsx'

// Thumb-friendly tab bar for phones and small tablets. The desktop header has the same links.
export default function BottomNav() {
  const { user, logout, isAdmin } = useAuth()
  const navigate = useNavigate()

  const tab = ({ isActive }) =>
    `flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] transition ${
      isActive ? 'font-semibold text-accent' : 'text-mute'
    }`

  return (
    <nav
      aria-label="Tabs"
      className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-card md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <NavLink to="/" end className={tab}>
        <HomeIcon width={22} height={22} />
        Home
      </NavLink>
      <NavLink to="/browse" className={tab}>
        <GridIcon width={22} height={22} />
        Browse
      </NavLink>
      <NavLink to={user ? '/library' : '/login'} className={tab}>
        <LibraryIcon width={22} height={22} />
        Library
      </NavLink>
      {isAdmin && (
        <NavLink to="/admin" className={tab}>
          <UserIcon width={22} height={22} />
          Admin
        </NavLink>
      )}
      {user ? (
        <button
          type="button"
          className="flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] text-mute"
          onClick={async () => {
            await logout()
            navigate('/')
          }}
        >
          <UserIcon width={22} height={22} />
          Log out
        </button>
      ) : (
        <NavLink to="/register" className={tab}>
          <UserIcon width={22} height={22} />
          Sign up
        </NavLink>
      )}
    </nav>
  )
}
