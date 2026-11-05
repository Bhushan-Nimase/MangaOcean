import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import BottomNav from './BottomNav.jsx'
import Footer from './Footer.jsx'
import Navbar from './Navbar.jsx'

// Normal pages: header on top, content fills the window at any size, tab bar on phones.
// The reader is separate (full screen) and doesn't use this.
export default function Layout() {
  const { pathname } = useLocation()

  // new page = start at the top
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main className="wrap flex-1 py-5 sm:py-8">
        <Outlet />
      </main>
      <Footer />
      <BottomNav />
    </div>
  )
}
