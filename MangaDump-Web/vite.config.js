import net from 'node:net'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Explicit IPv4 target (avoids Node 17+ resolving localhost to IPv6 ::1)
const BACKEND_PORT = process.env.BACKEND_PORT || 5251
const API = process.env.BACKEND_URL || `http://127.0.0.1:${BACKEND_PORT}`

// Plugin to verify backend reachability on startup and alert the developer
function backendHealthCheckPlugin(targetUrl) {
  return {
    name: 'backend-health-check',
    configureServer() {
      try {
        const url = new URL(targetUrl)
        const host = url.hostname || '127.0.0.1'
        const port = Number(url.port) || (url.protocol === 'https:' ? 443 : 80)

        const socket = net.createConnection({ host, port, timeout: 1500 })

        socket.on('connect', () => {
          socket.end()
        })

        socket.on('error', () => {
          console.warn(`\n⚠️  Backend not reachable at ${host}:${port} — start your backend server\n`)
        })

        socket.on('timeout', () => {
          socket.destroy()
          console.warn(`\n⚠️  Backend not reachable at ${host}:${port} — start your backend server\n`)
        })
      } catch (err) {
        console.warn(`[backend-health-check] Could not parse backend URL (${targetUrl}):`, err.message)
      }
    },
  }
}

// Proxy configuration with error logging configure hook
const proxyConfig = {
  target: API,
  changeOrigin: true,
  secure: false,
  configure: (proxy, options) => {
    proxy.on('error', (err, req) => {
      console.error(`[vite proxy error] ${req?.method || 'GET'} ${req?.url} -> ${options.target}:`, err?.message || err)
    })
  },
}

// `npm run build` writes the finished frontend straight into the ASP.NET project's wwwroot,
// so the backend serves the whole site (pages + API) from one origin.
const WWWROOT = fileURLToPath(new URL('../MangaDump/wwwroot', import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss(), backendHealthCheckPlugin(API)],

  build: {
    outDir: WWWROOT,
    emptyOutDir: false, // wwwroot also holds /uploads and other files - never wipe it
    assetsDir: 'assets',
  },

  // `npm run dev` (hot reload on :5173): forward API + uploads to the backend so the
  // HttpOnly refresh cookie stays same-origin and no CORS is involved.
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': proxyConfig,
      '/uploads': proxyConfig,
    },
  },
})
