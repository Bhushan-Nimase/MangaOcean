import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/layout/Layout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Home from './pages/Home.jsx'
import Search from './pages/Search.jsx'
import TitlePage from './pages/TitlePage.jsx'
import ReadOnline from './pages/ReadOnline.jsx'
import MangaDetail from './pages/MangaDetail.jsx'
import Reader from './pages/Reader.jsx'
import Library from './pages/Library.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import Admin from './pages/Admin.jsx'
import NotFound from './pages/NotFound.jsx'

function SearchRedirect() {
  const { search } = useLocation()
  return <Navigate to={`/browse${search}`} replace />
}

export default function App() {
  return (
    <Routes>
      {/* Full-screen reader: no site header, it has its own controls */}
      <Route path="/read/:chapterId" element={<ReadOnline />} />
      <Route path="/manga/:slug/chapter/:number" element={<Reader />} />

      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/browse" element={<Search />} />
        <Route path="/search" element={<SearchRedirect />} />
        <Route path="/title/:id" element={<TitlePage />} />

        {/* Titles added by hand in the admin area */}
        <Route path="/manga/:slug" element={<MangaDetail />} />

        <Route
          path="/library"
          element={
            <ProtectedRoute>
              <Library />
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute adminOnly>
              <Admin />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
