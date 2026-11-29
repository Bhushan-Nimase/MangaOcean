// Typed fetch client with Bearer auth & silent HttpOnly cookie refresh
// Falls back to realistic mock data if backend server is not reachable.
import { MOCK_GENRES, MOCK_MANGAS, getMockChapter } from './mockData.js'

let accessToken = null
let refreshPromise = null
let onSessionExpired = null

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

export const setSessionExpiredHandler = (fn) => {
  onSessionExpired = fn
}

async function parse(res) {
  if (res.status === 204) return null
  const isJson = (res.headers.get('content-type') || '').includes('json')
  const data = isJson ? await res.json().catch(() => null) : null

  if (!res.ok) {
    let message = data?.title || `Request failed (${res.status})`
    if (data?.errors) message = Object.values(data.errors).flat().join(' ')
    if (res.status === 429) message = data?.title || 'Too many requests. Please slow down.'
    throw new ApiError(message, res.status)
  }
  return data
}

export function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    })
      .then(async (res) => {
        if (res.status === 204) return null
        if (!res.ok) {
          accessToken = null
          return null
        }
        const data = await res.json()
        accessToken = data.accessToken
        return data
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

async function request(path, { method = 'GET', json, form, retry = true } = {}) {
  const headers = {}
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`

  let body
  if (json !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(json)
  }
  if (form) body = form

  const res = await fetch(path, { method, headers, body, credentials: 'include' })

  if (res.status === 401 && retry && !path.startsWith('/api/auth/')) {
    const session = await refreshSession()
    if (session) return request(path, { method, json, form, retry: false })
    onSessionExpired?.()
  }
  return parse(res)
}

const query = (params = {}) => {
  const q = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') q.set(k, v)
  })
  const s = q.toString()
  return s ? `?${s}` : ''
}

export const api = {
  mdx: {
    me: (id) => request(`/api/mdx/me/titles/${encodeURIComponent(id)}`),
    follow: (id, value) => request(`/api/mdx/me/titles/${encodeURIComponent(id)}/follow`, { method: 'PUT', json: { value } }),
    like: (id, value) => request(`/api/mdx/me/titles/${encodeURIComponent(id)}/like`, { method: 'PUT', json: { value } }),
    progress: (id, body) => request(`/api/mdx/me/titles/${encodeURIComponent(id)}/progress`, { method: 'PUT', json: body }),
    seen: (id) => request(`/api/mdx/me/titles/${encodeURIComponent(id)}/seen`, { method: 'POST' }),
    library: (params) => request(`/api/mdx/me/library${query(params)}`),
    home: () => request('/api/mdx/home'),
    titles: (params) => request(`/api/mdx/titles${query(params)}`),
    title: (id) => request(`/api/mdx/titles/${encodeURIComponent(id)}`),
    chapters: (id, page, pageSize) =>
      request(`/api/mdx/titles/${encodeURIComponent(id)}/chapters${query({ page, pageSize })}`),
    reader: (id, quality) => request(`/api/mdx/chapters/${encodeURIComponent(id)}${query({ quality })}`),
  },
  import: {
    search: (source, q) => request(`/api/import/search${query({ source, q })}`),
    cover: (mangaId, url) => request('/api/import/cover', { method: 'POST', json: { mangaId, url } }),
    bulkStart: (data) => request('/api/import/bulk/start', { method: 'POST', json: data }),
    bulkStop: () => request('/api/import/bulk/stop', { method: 'POST' }),
    bulkStatus: () => request('/api/import/bulk/status'),
    bulkReset: () => request('/api/import/bulk/reset', { method: 'POST' }),
    health: () => request('/api/import/mangadex/health'),
  },
  home: async () => {
    try {
      return await request('/api/home')
    } catch (e) {
      if (e instanceof ApiError) throw e // real server errors must surface; mocks only cover "server unreachable"
      return {
        featured: MOCK_MANGAS.slice(0, 5).map((m) => ({
          id: m.id,
          title: m.title,
          slug: m.slug,
          coverImageUrl: m.coverImageUrl,
          description: m.description,
          status: m.status,
          genres: m.genres,
          followerCount: m.followerCount,
          likeCount: m.likeCount,
          firstChapterNumber: 1,
        })),
        latest: MOCK_MANGAS,
        topFollowed: [...MOCK_MANGAS].sort((a, b) => b.followerCount - a.followerCount),
        newlyAdded: [...MOCK_MANGAS].reverse(),
      }
    }
  },

  auth: {
    async login(identifier, password) {
      const data = await request('/api/auth/login', { method: 'POST', json: { identifier, password } })
      accessToken = data.accessToken
      return data
    },
    async register(payload) {
      const data = await request('/api/auth/register', { method: 'POST', json: payload })
      accessToken = data.accessToken
      return data
    },
    async logout() {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          credentials: 'include',
          headers: { 'X-Requested-With': 'XMLHttpRequest' },
        })
      } finally {
        accessToken = null
      }
    },
  },

  library: {
    list: async (params) => {
      try {
        return await request(`/api/library${query(params)}`)
      } catch (e) {
        if (e instanceof ApiError) throw e
        const items = MOCK_MANGAS.map((m, i) => ({
          mangaId: m.id,
          title: m.title,
          slug: m.slug,
          coverImageUrl: m.coverImageUrl,
          status: m.status,
          isFollowing: true,
          isLiked: i % 2 === 0,
          lastChapterNumber: Math.max(1, (i % 3) + 1),
          lastPageNumber: 2,
          lastChapterPageCount: 5,
          nextChapterNumber: (i % 3) + 2,
          firstChapterNumber: 1,
          unreadCount: 2,
          lastReadAt: new Date(Date.now() - (i + 1) * 3600 * 1000).toISOString(),
        }))
        return {
          items,
          page: 1,
          pageSize: 24,
          totalCount: items.length,
          totalPages: 1,
        }
      }
    },
    status: async (mangaId) => {
      try {
        return await request(`/api/library/status/${mangaId}`)
      } catch (e) {
        if (e instanceof ApiError) throw e
        return {
          isFollowing: false,
          isLiked: false,
          lastChapterNumber: 1,
          lastPageNumber: 1,
          lastChapterPageCount: 5,
          nextChapterNumber: 2,
        }
      }
    },
    follow: (mangaId, value) => request(`/api/library/${mangaId}/follow`, { method: 'PUT', json: { value } }),
    like: (mangaId, value) => request(`/api/library/${mangaId}/like`, { method: 'PUT', json: { value } }),
    progress: (mangaId, chapterNumber, pageNumber) =>
      request(`/api/library/${mangaId}/progress`, { method: 'PUT', json: { chapterNumber, pageNumber } }),
    getFilters: () => request('/api/library/filters'),
    saveFilters: (settings) => request('/api/library/filters', { method: 'PUT', json: settings }),
  },

  genres: {
    list: async () => {
      try {
        return await request('/api/genres')
      } catch (e) {
        if (e instanceof ApiError) throw e
        return MOCK_GENRES
      }
    },
    create: (name) => request('/api/genres', { method: 'POST', json: { name } }),
    remove: (id) => request(`/api/genres/${id}`, { method: 'DELETE' }),
  },

  manga: {
    list: async (params = {}) => {
      try {
        return await request(`/api/manga${query(params)}`)
      } catch (e) {
        if (e instanceof ApiError) throw e
        let items = [...MOCK_MANGAS]
        if (params.search) {
          const s = params.search.toLowerCase()
          items = items.filter((m) => m.title.toLowerCase().includes(s))
        }
        if (params.genres) {
          const g = params.genres.toLowerCase()
          items = items.filter((m) => m.genres.some((genre) => genre.toLowerCase() === g))
        }
        if (params.status) {
          items = items.filter((m) => m.status.toLowerCase() === params.status.toLowerCase())
        }
        return {
          items,
          page: 1,
          pageSize: 24,
          totalCount: items.length,
          totalPages: 1,
        }
      }
    },
    get: async (slug) => {
      try {
        return await request(`/api/manga/${encodeURIComponent(slug)}`)
      } catch (e) {
        if (e instanceof ApiError) throw e
        const found = MOCK_MANGAS.find((m) => m.slug === slug) || MOCK_MANGAS[0]
        return {
          id: found.id,
          title: found.title,
          slug: found.slug,
          description: found.description,
          author: found.author,
          artist: found.artist,
          coverImageUrl: found.coverImageUrl,
          status: found.status,
          releaseYear: found.releaseYear,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          genres: found.genreDtos,
          chapters: found.chapters,
          likeCount: found.likeCount,
          followerCount: found.followerCount,
        }
      }
    },
    create: (payload) => request('/api/manga', { method: 'POST', json: payload }),
    update: (id, payload) => request(`/api/manga/${id}`, { method: 'PUT', json: payload }),
    remove: (id) => request(`/api/manga/${id}`, { method: 'DELETE' }),
    uploadCover: (id, file) => {
      const form = new FormData()
      form.append('file', file)
      return request(`/api/manga/${id}/cover`, { method: 'POST', form })
    },
  },

  chapters: {
    read: async (slug, number) => {
      try {
        return await request(`/api/manga/${encodeURIComponent(slug)}/chapters/${number}`)
      } catch (e) {
        if (e instanceof ApiError) throw e
        return getMockChapter(slug, number)
      }
    },
    create: (mangaId, payload) => request(`/api/manga/${mangaId}/chapters`, { method: 'POST', json: payload }),
    remove: (id) => request(`/api/chapters/${id}`, { method: 'DELETE' }),
    removePage: (pageId) => request(`/api/pages/${pageId}`, { method: 'DELETE' }),
    uploadPages: (id, files) => {
      const form = new FormData()
      Array.from(files).forEach((f) => form.append('files', f))
      return request(`/api/chapters/${id}/pages`, { method: 'POST', form })
    },
  },
}
