import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { initial, space, current, path, csv, reduce, selected } from '../src/domain/model.ts'
import { generate, defaults, detectProduct, budget, hints } from '../src/domain/generator.ts'
import { products, focuses } from '../src/domain/catalog.ts'
import { Database, api } from '../server/api.ts'
import { Readable } from 'node:stream'

const now = () => new Date().toISOString()
const advance = (store, ...commands) => commands.reduce((m, a) => reduce(m, a, now()), store)
const choose = (id) => ({ type: 'select', id })
const add = (prompt) => ({ type: 'generate', prompt })
const chat = { type: 'mode', mode: 'chat' }
const spatial = { type: 'mode', mode: 'canvas' }
const selectStore = (...commands) => advance(initial(), ...commands)
const node = (s) => selected(space(s.state))
const settings = (values) => ({ type: 'settings', settings: { ...defaults, ...values } })

test('all four example concepts match the brief exactly, without invented interaction events', () => {
  const start = initial()
  const w = space(start.state)
  assert.deepEqual(
    w.nodes.map((n) => [n.name, n.total, n.parent]),
    [
      ['Fold-Adjust', 2830, null],
      ['Compact-Fold', 2440, 1],
      ['Adjustable-Rail', 3240, 1],
      ['Tri-Brace', 2640, 1],
    ]
  )
  assert.deepEqual(
    w.nodes[1].parts.map((p) => p[1]),
    [1320, 640, 480]
  )
  assert.equal(start.events.length, 0)
})
test('every preset has positive itemised costs in cents and a validation plan', () => {
  for (const key of Object.keys(products)) {
    assert.equal(detectProduct(products[key][1]), key)
    const results = ['Everyday', ...hints].map((q) => generate(key, q, defaults, 1))
    assert.deepEqual(
      results.map((c) => c.focus),
      [...focuses]
    )
    for (const n of results) {
      assert.ok(n.parts.every(([name, c]) => name.length > 0 && Number.isSafeInteger(c) && c > 0))
      assert.equal(
        n.total,
        n.parts.reduce((s, p) => s + p[1], 0)
      )
      assert.ok(n.features.length >= 3 && n.validate && n.tradeoff)
    }
  }
})
test('adjustable is not stable and repeated focuses preserve a meaningful detail', () => {
  const first = generate('stand', 'adjustable height', defaults, 1)
  assert.equal(first.focus, 'Ergonomics')
  assert.equal(generate('stand', 'stable base', defaults, 2).focus, 'Stability')
  assert.equal(generate('stand', 'adjustable angle', defaults, 2, first).name, 'Adjustable-Rail Plus')
})
test('sibling prompts are excluded and saved snapshots are immutable', () => {
  const s = selectStore(
    choose(2),
    settings({ cost: 10 }),
    add('ergonomic'),
    choose(1),
    add('increase stability')
  )
  const w = space(s.state)
  assert.deepEqual(
    path(w, w.nodes[4]).map((c) => c.id),
    [1, 2, 5]
  )
  assert.deepEqual(
    path(w, w.nodes[5]).map((c) => c.id),
    [1, 6]
  )
  assert.equal(w.nodes[4].total, 3630)
  assert.equal(w.nodes[4].settings.cost, 10)
  assert.equal(w.nodes[5].settings.cost, 40)
  assert.ok(w.nodes[4].total > w.nodes[4].settings.cost * 100)
  assert.equal(w.nodes[1].settings.cost, 40)
  assert.ok(s.events.some((e) => e.action === 'backtrack'))
})
test('sliders steer the next variation and do not reduce estimates to meet a target', () => {
  const a = selectStore(choose(1), settings({ ergo: 9 }), add(''))
  const b = selectStore(choose(1), settings({ complexity: 9 }), add(''))
  const c = selectStore(choose(1), settings({ cost: 10 }), add(''))
  assert.equal(node(a).focus, 'Ergonomics')
  assert.equal(node(b).focus, 'Stability')
  assert.equal(node(c).focus, 'Economy')
  assert.ok(node(c).total > 1000)
  assert.equal(node(selectStore(choose(1), settings({ cost: 10 }), add('portable'))).total, 2440)
})
test('linear refinements always follow the latest reply even while inspecting an older one', () => {
  const s = selectStore(chat, add('portable'), choose(1), add('stable'))
  assert.equal(node(s).parent, 2)
  assert.equal(current(s.state).canvas.nodes.length, 4)
  assert.equal(node(advance(s, spatial)).id, 3)
})
test('manual positions, stars and undo/redo remain consistent after serialisation', () => {
  const s = selectStore(
    { type: 'move', id: 4, pos: { x: 820, y: 330 } },
    { type: 'star', id: 4 },
    { type: 'undo' }
  )
  assert.equal(space(s.state).nodes.length, 3)
  const t = advance(JSON.parse(JSON.stringify(s)), { type: 'redo' })
  assert.equal(node(t).starred, true)
  assert.equal(node(t).pos.x, 820)
  assert.deepEqual(space(advance(s, add('portable')).state).redo, [])
  assert.equal(node(advance(s, add('portable'))).id, 5)
})
test('new briefs persist independently, clearing a single view preserves its sibling', () => {
  const s = selectStore(
    { type: 'new', product: 'lamp', brief: 'A desk lamp for $35', settings: { ...defaults, cost: 35 } },
    add('stable'),
    { type: 'reset' }
  )
  assert.equal(space(s.state).nodes.length, 0)
  assert.equal(current(s.state).chat.nodes.length, 1)
  assert.equal(node(advance(s, add(''))).product, 'lamp')
  assert.equal(node(advance(s, { type: 'project', id: 1 })).product, 'stand')
  assert.equal(advance(s, { type: 'demo' }).state.projects.length, 3)
})
test('invalid edits fail before saving', () => {
  for (const a of [
    choose(22),
    settings({ cost: 101 }),
    settings({ complexity: -1 }),
    add('0'.repeat(601)),
    { type: 'unknown' },
    { type: 'move', id: 1, pos: { x: null, y: 5 } },
    { type: 'new', product: 'foo', settings: defaults, brief: 'test' },
    { type: 'new', product: 'stand', settings: defaults, brief: 'Budget of $50' },
  ])
    assert.throws(() => selectStore(a))
  assert.equal(budget('A small lamp under $35.'), 35)
  assert.equal(budget('A bag for 14 inch laptops under 60 USD.'), 60)
})
test('CSV preserves event order, escapes quotes and guards spreadsheet formulas', () => {
  const s = selectStore(choose(1), { type: 'inspect', detail: '=foo,"bar"' })
  assert.ok(csv(s.events).includes('""bar""'))
  assert.ok(csv(s.events).includes("'=foo"))
  assert.equal(csv(s.events).split('\r\n').length, 4)
})
test('SQLite reopens cleanly, prevents stale writes and rolls back invalid changes', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'bc-save-'))
  let db = new Database(folder)
  t.after(() => {
    db.close()
    rmSync(folder, { recursive: true, force: true })
  })
  const s = selectStore(choose(2), add('stable'), { type: 'star', id: 5 })
  for (const [i, a] of [choose(2), add('stable'), { type: 'star', id: 5 }].entries())
    db.write(i, a, s.events[i].timestamp)
  assert.throws(() => db.write(1, choose(1), now()), /conflict/)
  assert.throws(() => db.write(3, choose(101), now()))
  db.close()
  db = new Database(folder)
  assert.deepEqual(db.read(), s)
})
test('API enforces its request format, revision and same-origin policy', async (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'bc-api-'))
  const db = new Database(folder)
  t.after(() => {
    db.close()
    rmSync(folder, { recursive: true, force: true })
  })
  const handle = api(db)
  async function request(method, url, payload, headers = {}) {
    const req = Object.assign(Readable.from([JSON.stringify(payload)]), { method, url, headers })
    let status = 0,
      body
    await handle(req, {
      writeHead: (code) => {
        status = code
      },
      end: (data) => {
        body = JSON.parse(data)
      },
    })
    return { status, body }
  }
  const payload = { revision: 0, action: add('stable'), at: now() }
  const headers = { 'content-type': 'application/json', 'x-branchcanvas': '1' }
  assert.equal((await request('POST', '/api/actions', payload)).status, 415)
  assert.equal(
    (await request('POST', '/api/actions', payload, { ...headers, 'sec-fetch-site': 'cross-site' }))
      .status,
    403
  )
  assert.equal((await request('POST', '/api/actions', payload, headers)).status, 200)
  assert.equal((await request('POST', '/api/actions', payload, headers)).status, 409)
  const result = await request('GET', '/api/state', {})
  assert.equal(result.body.revision, 1)
  assert.equal(result.body.events[0].action, 'branch')
  assert.equal(node(result.body).focus, 'Stability')
})

import { outline } from '../src/domain/layout.ts'
test('compact layout preserves parent order and isolates mobile drags', () => {
  const s = selectStore(choose(2), add('ergonomic'))
  const w = space(s.state)
  assert.deepEqual(
    outline(w.nodes).map((n) => n.id),
    [1, 2, 5, 3, 4]
  )
  const r = advance(s, { type: 'move', compact: true, id: 2, pos: { x: 44, y: 222 } })
  const edited = space(r.state)
  assert.deepEqual(outline(edited.nodes)[1].pos, { x: 44, y: 222 })
  assert.deepEqual(edited.nodes[1].pos, w.nodes[1].pos)
  assert.deepEqual(
    outline(space(advance(r, { type: 'arrange' }).state).nodes)[1].pos,
    outline(w.nodes)[1].pos
  )
})

import { localHandler } from '../server/http.ts'
import { readFileSync, existsSync } from 'node:fs'
const release = new URL('../dist/index.html', import.meta.url)

test(
  'the local handler serves the built page on the configured port and rejects a mismatched host',
  { skip: !existsSync(release) },
  async (t) => {
    const folder = mkdtempSync(join(tmpdir(), 'bc-http-'))
    const db = new Database(folder)
    t.after(() => {
      db.close()
      rmSync(folder, { recursive: true, force: true })
    })
    const handler = localHandler(db, 4173)
    async function serve(host, url = '/') {
      let status, headers, body
      await handler(
        { headers: { host }, method: 'GET', url },
        {
          writeHead: (code, h) => {
            status = code
            headers = h
          },
          end: (html) => {
            body = html
          },
        }
      )
      return { status, headers, body }
    }
    const portable = readFileSync(release, 'utf8')
    const flag = '<meta name="branchcanvas-api" content="local">'
    assert.equal(portable.includes(flag), false)
    assert.ok(portable.includes('data:font/woff2'))
    assert.ok(!/<script[^>]+src=/i.test(portable))
    for (const host of ['127.0.0.1:4173', 'localhost:4173']) {
      const r = await serve(host)
      assert.equal(r.status, 200)
      assert.match(r.headers['Content-Type'], /text\/html/)
      assert.equal(r.body.replace(flag, ''), portable)
      assert.ok(r.body.includes(flag + '</head>'))
      assert.equal(JSON.parse((await serve(host, '/api/state')).body).revision, 0)
      assert.equal((await serve(host, '/data/branchcanvas.sqlite')).status, 404)
    }
    assert.equal((await serve('localhost:3000')).status, 403)
    assert.equal((await serve('example.org:4173')).status, 403)
  }
)
