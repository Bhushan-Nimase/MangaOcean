import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { MOCK_GENRES, MOCK_MANGAS, getMockChapter } from '../src/lib/mockData.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const WWWROOT = path.resolve(__dirname, '../../MangaDump/wwwroot')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
}

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url, 'http://127.0.0.1:4173')
  const reqPath = urlObj.pathname

  // 1. API Endpoints Mock / Fetch Server
  if (reqPath === '/api/home') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(
      JSON.stringify({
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
      }),
    )
    return
  }

  if (reqPath === '/api/genres') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(MOCK_GENRES))
    return
  }

  if (reqPath === '/api/manga') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(
      JSON.stringify({
        items: MOCK_MANGAS,
        page: 1,
        pageSize: 24,
        totalCount: MOCK_MANGAS.length,
        totalPages: 1,
      }),
    )
    return
  }

  if (reqPath.startsWith('/api/manga/') && reqPath.includes('/chapters/')) {
    const parts = reqPath.split('/')
    const slug = parts[3]
    const num = parts[5] || '1'
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(getMockChapter(slug, num)))
    return
  }

  if (reqPath.startsWith('/api/manga/')) {
    const slug = reqPath.replace('/api/manga/', '')
    const found = MOCK_MANGAS.find((m) => m.slug === slug) || MOCK_MANGAS[0]
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(
      JSON.stringify({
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
      }),
    )
    return
  }

  if (reqPath.startsWith('/api/library/status/')) {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(
      JSON.stringify({
        isFollowing: true,
        isLiked: true,
        lastChapterNumber: 1,
        lastPageNumber: 2,
        lastChapterPageCount: 5,
        nextChapterNumber: 2,
      }),
    )
    return
  }

  if (reqPath === '/api/library') {
    const items = MOCK_MANGAS.map((m, i) => ({
      mangaId: m.id,
      title: m.title,
      slug: m.slug,
      coverImageUrl: m.coverImageUrl,
      status: m.status,
      isFollowing: true,
      isLiked: i % 2 === 0,
      lastChapterNumber: (i % 3) + 1,
      lastPageNumber: 2,
      lastChapterPageCount: 5,
      nextChapterNumber: (i % 3) + 2,
      firstChapterNumber: 1,
      unreadCount: 2,
      lastReadAt: new Date(Date.now() - (i + 1) * 3600 * 1000).toISOString(),
    }))
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(
      JSON.stringify({
        items,
        page: 1,
        pageSize: 24,
        totalCount: items.length,
        totalPages: 1,
      }),
    )
    return
  }

  // 2. Static File Serving with SPA fallback
  let filePath = path.join(WWWROOT, reqPath)
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(WWWROOT, 'index.html')
  }

  const ext = path.extname(filePath).toLowerCase()
  const contentType = MIME[ext] || 'application/octet-stream'

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404)
      res.end('Not found')
      return
    }
    res.writeHead(200, { 'Content-Type': contentType })
    res.end(data)
  })
})

server.listen(4173, '127.0.0.1', () => {
  console.log('SPA server listening on http://127.0.0.1:4173')
})
