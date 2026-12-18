import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'

const API_ROUTES = new Set(['auth', 'browser', 'chat', 'chess', 'health', 'media', 'sessions'])

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let total = 0
    req.on('data', (chunk) => {
      total += chunk.length
      if (total > 12 * 1024 * 1024) {
        reject(new Error('Request body too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function devApiPlugin() {
  return {
    name: 'ocita-dev-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url || ''
        if (!rawUrl.startsWith('/api/')) return next()

        const url = new URL(rawUrl, 'http://localhost')
        const route = url.pathname.slice('/api/'.length).replace(/\/+$/, '')
        if (!API_ROUTES.has(route)) return next()

        const handlerFile = path.resolve(__dirname, 'api', `${route}.js`)
        if (!fs.existsSync(handlerFile)) return next()

        try {
          req.query = Object.fromEntries(url.searchParams.entries())
          if (req.method !== 'GET' && req.method !== 'HEAD') {
            const raw = await readRawBody(req)
            req.body = raw ? JSON.parse(raw) : {}
          }

          let statusCode = 200
          const resAdapter = {
            setHeader: (k, v) => res.setHeader(k, v),
            status(code) {
              statusCode = code
              return this
            },
            json(payload) {
              if (!res.headersSent) {
                res.statusCode = statusCode
                res.setHeader('Content-Type', 'application/json')
              }
              res.end(JSON.stringify(payload))
              return this
            },
            send(payload) {
              if (!res.headersSent) {
                res.statusCode = statusCode
              }
              res.end(payload)
              return this
            },
            end(payload) {
              if (!res.headersSent) {
                res.statusCode = statusCode
              }
              res.end(payload)
              return this
            },
          }

          const mod = await server.ssrLoadModule(handlerFile)
          await mod.default(req, resAdapter)
        } catch (err) {
          console.error(`Dev API error (${route}):`, err)
          if (!res.headersSent) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: 'Dev API request failed' }))
          }
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), devApiPlugin()],
  server: {
    port: 5173,
    allowedHosts: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
    extensions: ['.js', '.jsx', '.ts', '.tsx', '.json'],
  },
})
