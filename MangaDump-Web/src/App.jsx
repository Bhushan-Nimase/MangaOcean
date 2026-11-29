import { lazy, Suspense } from 'react'
import { Outlet, Route, Routes } from 'react-router-dom'
import Layout from './components/layout/Layout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Home from './pages/Home.jsx'

// Route-level code splitting: Reader and other screens are separate lazy chunks
const Browse = lazy(() => import('./pages/Browse.jsx'))
const MangaDetail = lazy(() => import('./pages/MangaDetail.jsx'))
const Reader = lazy(() => import('./pages/Reader.jsx'))
const Library = lazy(() => import('./pages/Library.jsx'))
const Login = lazy(() => import('./pages/Login.jsx'))
const Register = lazy(() => import('./pages/Register.jsx'))
const Admin = lazy(() => import('./pages/Admin.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))

function PageFallback() {
  return (
    <div className="w-full py-16 flex justify-center items-center">
      <div className="w-full max-w-sm p-6 bg-[var(--surface)] border-2 border-[var(--border)] shadow-[2px_2px_0_var(--border)] text-center">
        <div className="w-8 h-8 mx-auto mb-3 bg-[var(--accent)] text-[var(--accent-contrast)] text-[var(--text-primary)] font-heading font-black text-sm flex items-center justify-center border-2 border-[var(--border)] animate-pulse">
          印
        </div>
        <p className="font-mono text-xs uppercase tracking-wider text-[var(--text-muted)]">
          LOADING PLATE...
        </p>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      {/* 1. Standalone Full-screen Manga Reader (100dvh, isolated chunk) */}
      <Route
        path="/series/:slug/chapter/:number"
        element={
          <Suspense fallback={<PageFallback />}>
            <Reader />
          </Suspense>
        }
      />
      <Route
        path="/manga/:slug/chapter/:number"
        element={
          <Suspense fallback={<PageFallback />}>
            <Reader />
          </Suspense>
        }
      />

      {/* 2. Main Site Layout (Sidebar on Desktop, Navbar on Mobile, 100dvh internal scroll) */}
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />

        {/* Catalog & Search */}
        <Route
          path="/browse"
          element={
            <Suspense fallback={<PageFallback />}>
              <Browse />
            </Suspense>
          }
        />
        <Route
          path="/search"
          element={
            <Suspense fallback={<PageFallback />}>
              <Browse />
            </Suspense>
          }
        />

        {/* Series detail */}
        <Route
          path="/series/:slug"
          element={
            <Suspense fallback={<PageFallback />}>
              <MangaDetail />
            </Suspense>
          }
        />
        <Route
          path="/manga/:slug"
          element={
            <Suspense fallback={<PageFallback />}>
              <MangaDetail />
            </Suspense>
          }
        />

        {/* Library */}
        <Route
          path="/library"
          element={
            <Suspense fallback={<PageFallback />}>
              <Library />
            </Suspense>
          }
        />

        {/* Auth pages */}
        <Route
          path="/login"
          element={
            <Suspense fallback={<PageFallback />}>
              <Login />
            </Suspense>
          }
        />
        <Route
          path="/register"
          element={
            <Suspense fallback={<PageFallback />}>
              <Register />
            </Suspense>
          }
        />

        {/* Admin management */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute adminOnly>
              <Suspense fallback={<PageFallback />}>
                <Admin />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path="*"
          element={
            <Suspense fallback={<PageFallback />}>
              <NotFound />
            </Suspense>
          }
        />
      </Route>
    </Routes>
  )
}
