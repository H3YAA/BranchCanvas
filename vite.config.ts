import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { Database, api } from './server/api.ts'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'local-studio-api',
      apply: 'serve',
      configureServer(server) {
        const db = new Database()
        const handle = api(db)
        server.middlewares.use((req, res, next) =>
          req.url?.startsWith('/api/') ? void handle(req, res) : next()
        )
        server.httpServer?.once('close', () => db.close())
      },
      transformIndexHtml(html) {
        return html.replace('</head>', '<meta name="branchcanvas-api" content="local"></head>')
      },
    },
    viteSingleFile(),
  ],
  build: { target: 'es2022', assetsInlineLimit: 2000000 },
})
