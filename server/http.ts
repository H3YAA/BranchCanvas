import { readFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { api, type Database } from './api.ts'

// Only serve the prebuilt page and API on the explicitly configured loopback port.
export function localHandler(db: Database, port: number) {
  const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8').replace(
    '</head>',
    '<meta name="branchcanvas-api" content="local"></head>'
  )
  const handle = api(db)
  return async (req: IncomingMessage, res: ServerResponse) => {
    const host = req.headers.host?.toLowerCase()
    if (!['127.0.0.1:' + port, 'localhost:' + port].includes(host ?? '')) {
      res.writeHead(403)
      res.end()
      return
    }
    const path = req.url?.split('?')[0]
    if (path?.startsWith('/api/')) return handle(req, res)
    if (req.method === 'GET' && (path === '/' || path === '/index.html')) {
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'Content-Security-Policy':
          "default-src 'self'; connect-src 'self'; script-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
      })
      res.end(html)
      return
    }
    res.writeHead(404)
    res.end()
  }
}
