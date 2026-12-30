import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { apply, initial, type State, type Action, type EventRow } from '../src/domain/model.ts'

export class Database {
  db: DatabaseSync
  constructor(folder = process.env.BRANCHCANVAS_DATA || 'data') {
    mkdirSync(folder, { recursive: true })
    this.db = new DatabaseSync(resolve(folder, 'branchcanvas.sqlite'))
    this.db.exec(`PRAGMA busy_timeout = 3000;
      PRAGMA journal_mode=WAL;
      CREATE TABLE IF NOT EXISTS studio(id INTEGER PRIMARY KEY CHECK(id=1),revision INTEGER NOT NULL,content TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS history(revision INTEGER PRIMARY KEY, event TEXT NOT NULL);`)
    this.db.prepare('INSERT OR IGNORE INTO studio VALUES (1,0,?)').run(JSON.stringify(initial().state))
  }
  snapshot() {
    const row = this.db.prepare('SELECT * FROM studio WHERE id=1').get()!
    return { state: JSON.parse(String(row.content)) as State, revision: Number(row.revision) }
  }
  read() {
    const studio = this.snapshot()
    const events = this.db
      .prepare('SELECT event FROM history WHERE revision<=? ORDER BY revision')
      .all(studio.revision)
      .map((row) => JSON.parse(String(row.event)) as EventRow)
    return { ...studio, events }
  }
  write(revision: number, action: Action, at: string) {
    this.db.exec('BEGIN IMMEDIATE')
    try {
      const latest = this.snapshot()
      if (latest.revision !== revision) throw Error('conflict')
      const { state, event } = apply(latest.state, action, at)
      this.db
        .prepare('UPDATE studio SET content=?, revision=? WHERE id=1')
        .run(JSON.stringify(state), revision + 1)
      this.db.prepare('INSERT INTO history VALUES(?,?)').run(revision + 1, JSON.stringify(event))
      this.db.exec('COMMIT')
      return {
        revision: revision + 1,
        event,
        workspace: state.projects.find((p) => p.id === state.active)?.[state.mode],
      }
    } catch (err) {
      this.db.exec('ROLLBACK')
      throw err
    }
  }
  close() {
    this.db.close()
  }
}

export function api(db: Database) {
  return async (req: IncomingMessage, res: ServerResponse) => {
    const send = (code: number, data: unknown) => {
      res.writeHead(code, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      })
      res.end(JSON.stringify(data))
    }
    const url = req.url?.split('?')[0]
    try {
      if (req.headers['sec-fetch-site'] === 'cross-site')
        return send(403, { error: 'Same-origin requests only.' })
      if (url === '/api/state' && req.method === 'GET') return send(200, db.read())
      if (url !== '/api/actions' || req.method !== 'POST')
        return send(404, { error: 'Unknown endpoint.' })
      if (
        !req.headers['content-type']?.startsWith('application/json') ||
        req.headers['x-branchcanvas'] !== '1'
      )
        return send(415, { error: 'Expected JSON from the local app.' })
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (body.length > 16384) return send(413, { error: 'Request is too large.' })
      }
      const { revision, action, at } = JSON.parse(body)
      if (
        !Number.isSafeInteger(revision) ||
        !action ||
        typeof at !== 'string' ||
        new Date(at).toISOString() !== at
      )
        return send(400, { error: 'Invalid action envelope.' })
      send(200, db.write(revision, action, at))
    } catch (e) {
      if (e instanceof Error && e.message === 'conflict')
        return send(409, { error: 'Workspace was updated in another tab.' })
      send(400, { error: 'Could not apply this action. Check the command and local storage.' })
    }
  }
}
