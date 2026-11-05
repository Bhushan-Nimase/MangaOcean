import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const WWWROOT = path.resolve(__dirname, '../../MangaDump/wwwroot')
const ARTIFACT_DIR = 'C:\\Users\\Bhushan\\.gemini\\antigravity\\brain\\a1d723ef-595d-485e-a74f-fc8659dc5084\\screenshots'
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

if (!fs.existsSync(ARTIFACT_DIR)) {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true })
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
}

const server = http.createServer((req, res) => {
  let reqPath = req.url.split('?')[0]
  if (reqPath === '/') reqPath = '/index.html'

  let filePath = path.join(WWWROOT, reqPath)
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(WWWROOT, 'index.html')
  }

  const ext = path.extname(filePath).toLowerCase()
  const contentType = MIME_TYPES[ext] || 'application/octet-stream'

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500)
      res.end('Error loading file')
      return
    }
    res.writeHead(200, { 'Content-Type': contentType })
    res.end(content)
  })
})

const PORT = 4173
server.listen(PORT, async () => {
  console.log(`Static server running on http://127.0.0.1:${PORT}`)

  const screens = [
    { name: 'home', path: '/' },
    { name: 'browse', path: '/browse' },
    { name: 'manga-detail', path: '/series/blade-of-shadows' },
    { name: 'reader', path: '/series/blade-of-shadows/chapter/1' },
    { name: 'library', path: '/library' },
  ]

  const viewports = [
    { name: 'mobile-390', width: 390, height: 844 },
    { name: 'tablet-768', width: 768, height: 1024 },
    { name: 'desktop-1440', width: 1440, height: 900 },
  ]

  for (const screen of screens) {
    for (const vp of viewports) {
      const filename = `${screen.name}-${vp.name}.png`
      const outputPath = path.join(ARTIFACT_DIR, filename)
      const targetUrl = `http://127.0.0.1:${PORT}${screen.path}`

      console.log(`Capturing ${filename} (${vp.width}x${vp.height}) -> ${targetUrl}`)

      await new Promise((resolve) => {
        const chrome = spawn(CHROME_PATH, [
          '--headless=new',
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-gpu',
          `--window-size=${vp.width},${vp.height}`,
          '--hide-scrollbars',
          '--virtual-time-budget=3500',
          `--screenshot=${outputPath}`,
          targetUrl,
        ])

        chrome.on('close', (code) => {
          if (fs.existsSync(outputPath)) {
            console.log(`✓ Saved ${filename} (${fs.statSync(outputPath).size} bytes)`)
          } else {
            console.error(`✗ Failed to capture ${filename} (code: ${code})`)
          }
          resolve()
        })
      })
    }
  }

  server.close(() => {
    console.log('Finished capturing all screenshots.')
    process.exit(0)
  })
})
