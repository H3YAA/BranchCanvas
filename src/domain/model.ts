import { products, type Product } from './catalog.ts'
import {
  generate,
  defaults,
  validateBrief,
  type Concept,
  type Settings,
  type Point,
} from './generator.ts'
import { arrange, placeChild, outline } from './layout.ts'
export type Mode = 'canvas' | 'chat'
export interface Space {
  nodes: Concept[]
  selected: number | null
  settings: Settings
  next: number
  redo: Concept[]
  manual: boolean
}
export interface Project {
  id: number
  brief: string
  product: Product
  initial: Settings
  canvas: Space
  chat: Space
}
export interface State {
  version: 1
  projects: Project[]
  active: number
  mode: Mode
}
export type Action =
  | { type: 'mode'; mode: Mode }
  | { type: 'project'; id: number }
  | { type: 'new'; product: Product; brief: string; settings: Settings }
  | { type: 'demo' | 'reset' | 'undo' | 'arrange' }
  | { type: 'redo' }
  | { type: 'settings'; settings: Settings }
  | { type: 'select' | 'star'; id: number }
  | { type: 'move'; id: number; pos: Point; compact?: boolean }
  | { type: 'generate'; prompt: string }
  | {
      type: 'inspect' | 'compare' | 'export' | 'pan' | 'zoom' | 'fit' | 'help' | 'tool' | 'open'
      detail: string
    }
export interface EventRow {
  timestamp: string
  project: number
  mode: Mode
  action: string
  node: number | null
  parent: number | null
  previous: number | null
  detail: string
  target: number
  ergonomics: number
  complexity: number
  costCents: number | null
}
export interface Store {
  state: State
  events: EventRow[]
  revision: number
}
export const current = (s: State) => s.projects.find((p) => p.id === s.active)!
export const space = (s: State) => current(s)[s.mode]
export const selected = (w: Space) => w.nodes.find((n) => n.id === w.selected)
export const latest = (w: Space) => w.nodes.at(-1)
export function path(w: Space, n: Concept) {
  const nodes = new Map(w.nodes.map((item) => [item.id, item]))
  const result: Concept[] = []
  for (let c: Concept | undefined = n; c; c = c.parent ? nodes.get(c.parent) : undefined)
    result.unshift(c)
  return result
}
export function makeProject(id: number, product: Product, brief: string, settings: Settings): Project {
  const start = (): Space => ({
    nodes: [generate(product, brief, settings, 1)],
    selected: 1,
    next: 2,
    redo: [],
    manual: false,
    settings: { ...settings },
  })
  return { id, product, brief, initial: settings, canvas: start(), chat: start() }
}
function demoProject(id: number) {
  const p = makeProject(id, 'stand', products.stand[1], defaults)
  const root = p.canvas.nodes[0]
  const children = [
    'Make it compact and portable.',
    'Focus on ergonomics and adjustable height.',
    'Improve stability on a small desk.',
  ].map((text, i) => generate('stand', text, defaults, i + 2, root))
  children[0].starred = true
  p.canvas.nodes = arrange([root, ...children])
  p.canvas.selected = 3
  p.canvas.next = 5
  return p
}
export function initial(): Store {
  return {
    state: { version: 1, mode: 'canvas', projects: [demoProject(1)], active: 1 },
    events: [],
    revision: 0,
  }
}
const check = (test: unknown, err = 'Invalid command.') => {
  if (!test) throw Error(err)
}
const isNum = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max
function settings(input: Settings): Settings {
  const { cost, ergo, complexity } = input
  check(
    isNum(cost, 10, 100) && isNum(ergo, 1, 10) && isNum(complexity, 1, 10),
    'Constraint out of range.'
  )
  return { cost, ergo, complexity }
}
function find(w: Space, id: number) {
  const n = w.nodes.find((n) => n.id === id)
  if (!n) throw Error('Concept not found.')
  return n
}
// Each command is validated and applied atomically to one workspace.
// Both the portable build and the SQLite server run this exact reducer.
export function apply(state: State, action: Action, at: string): { state: State; event: EventRow } {
  const a = action
  const p = current(state),
    mode = state.mode
  const w = { ...p[mode] }
  const prev = w.selected
  let target: number | undefined,
    label: string = a.type,
    detail = ''
  let changed = true,
    next = state
  switch (a.type) {
    case 'mode':
      check(a.mode === 'canvas' || a.mode === 'chat')
      next = { ...state, mode: a.mode }
      changed = false
      break
    case 'project':
      check(state.projects.some((p) => p.id === a.id))
      next = { ...state, active: a.id }
      changed = false
      break
    case 'new':
    case 'demo': {
      const id = state.projects.length + 1
      check(
        id <= 100,
        'This local studio supports 100 projects. Export your work before starting a fresh database.'
      )
      if (a.type === 'new') {
        check(typeof a.brief === 'string')
        validateBrief(a.product, a.brief, a.settings.cost)
      }
      const project =
        a.type === 'new'
          ? makeProject(id, a.product, a.brief.trim(), settings(a.settings))
          : demoProject(id)
      next = {
        ...state,
        projects: [...state.projects, project],
        active: id,
        mode: a.type === 'demo' ? 'canvas' : mode,
      }
      detail = project.product
      changed = false
      break
    }
    case 'reset':
      w.selected = null
      w.nodes = []
      w.redo = []
      w.settings = p.initial
      w.manual = false
      break
    case 'settings':
      w.settings = settings(a.settings)
      break
    case 'star': {
      const node = find(w, a.id)
      if (node.starred) label = 'unstar'
      target = a.id
      w.nodes = w.nodes.map((n) => (n === node ? { ...n, starred: !n.starred } : n))
      break
    }
    case 'move': {
      check(mode === 'canvas')
      const { x, y } = a.pos
      check(Number.isFinite(x) && Number.isFinite(y) && Math.max(Math.abs(x), Math.abs(y)) < 1e6)
      const card = find(w, a.id)
      target = card.id
      if (a.compact === true) {
        const previous = outline(w.nodes).find((n) => n.id === a.id)!.pos
        const offset = {
          x: x - previous.x + (card.offset?.x ?? 0),
          y: y - previous.y + (card.offset?.y ?? 0),
        }
        w.nodes = w.nodes.map((n) => (n === card ? { ...n, offset } : n))
      } else {
        w.manual = true
        w.nodes = w.nodes.map((n) => (n === card ? { ...n, pos: { x, y } } : n))
      }
      detail = Math.round(x) + ',' + Math.round(y)
      break
    }
    case 'arrange':
      check(mode === 'canvas')
      w.nodes = arrange(w.nodes.map(({ offset, ...n }) => n))
      w.manual = false
      break
    case 'select': {
      const n = find(w, a.id)
      if (prev && prev !== n.id && path(w, find(w, prev)).some((c) => c.id === n.id)) label = 'backtrack'
      w.selected = n.id
      if (mode === 'canvas' && prev !== n.id) w.settings = { ...n.settings }
      break
    }
    case 'generate':
    case 'redo': {
      check(w.nodes.length < 200, 'This workspace has 200 concepts. Start a new brief to continue.')
      const parent = mode === 'canvas' ? selected(w) : latest(w)
      let n: Concept
      if (a.type === 'redo') {
        const item = w.redo.at(-1)
        if (!item) throw Error('Nothing to redo.')
        w.redo = w.redo.slice(0, -1)
        n = { ...item }
        w.settings = n.settings
      } else {
        check(typeof a.prompt === 'string' && a.prompt.length <= 600, 'Refinement too long.')
        const prompt = parent ? a.prompt.trim() || 'Explore another direction.' : p.brief
        n = generate(p.product, prompt, w.settings, w.next++, parent)
        if (w.manual && parent) n.pos = placeChild(w.nodes, parent)
        w.redo = []
        label = !parent ? 'root' : mode === 'canvas' ? 'branch' : 'refine'
      }
      w.nodes = [...w.nodes, n]
      w.selected = n.id
      if (mode === 'canvas' && !w.manual) w.nodes = arrange(w.nodes)
      detail = n.focus
      break
    }
    case 'undo': {
      const n = latest(w)
      if (!n) throw Error('Nothing to undo.')
      w.nodes = w.nodes.slice(0, -1)
      w.redo = [...w.redo, n]
      w.selected = n.parent
      if (mode === 'canvas' && !w.manual) w.nodes = arrange(w.nodes)
      w.settings = selected(w)?.settings ?? p.initial
      detail = 'Removed N' + n.id
      break
    }
    case 'inspect':
    case 'compare':
    case 'export':
    case 'pan':
    case 'zoom':
    case 'fit':
    case 'help':
    case 'tool':
    case 'open':
      check(typeof a.detail === 'string' && a.detail.length <= 200)
      detail = a.detail
      changed = false
      break
    default:
      throw Error('Unknown command.')
  }
  if (changed)
    next = {
      ...state,
      projects: state.projects.map((item) => (item === p ? { ...p, [mode]: w } : item)),
    }
  const after = space(next)
  const n = target ? find(after, target) : selected(after)
  const event = {
    timestamp: at,
    project: next.active,
    mode: next.mode,
    action: label,
    node: n?.id ?? null,
    parent: n?.parent ?? null,
    previous: prev,
    detail,
    target: after.settings.cost,
    ergonomics: after.settings.ergo,
    complexity: after.settings.complexity,
    costCents: n?.total ?? null,
  }
  return { state: next, event }
}
export function reduce(store: Store, action: Action, at: string): Store {
  const { state, event } = apply(store.state, action, at)
  return { state, events: [...store.events, event], revision: store.revision + 1 }
}
export function csv(entries: EventRow[]) {
  const columns: (keyof EventRow)[] = [
    'timestamp',
    'project',
    'mode',
    'action',
    'node',
    'parent',
    'previous',
    'detail',
    'target',
    'ergonomics',
    'complexity',
    'costCents',
  ]
  const escape = (val: string | number | null) => {
    let str = String(val ?? '')
    if (typeof val === 'string' && /^\s*[=+@-]/.test(str)) str = "'" + str
    return '"' + str.replaceAll('"', '""') + '"'
  }
  return (
    [columns.join(','), ...entries.map((e) => columns.map((k) => escape(e[k])).join(','))].join('\r\n') +
    '\r\n'
  )
}
