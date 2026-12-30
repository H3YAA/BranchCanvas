import type { Concept, Point } from './generator.ts'
export const WIDTH = 208,
  HEIGHT = 202,
  STEP = WIDTH + 34,
  LEVEL = HEIGHT + 82
// Allocate a column per leaf and centre each parent above its own sub-tree.
export function arrange(list: Concept[]): Concept[] {
  const children = new Map<number, Concept[]>()
  for (const n of list) {
    const p = n.parent ?? 0
    if (!children.has(p)) children.set(p, [])
    children.get(p)!.push(n)
  }
  const positions = new Map<number, Point>()
  let next = 0
  function position(n: Concept, depth: number): number {
    const xs = (children.get(n.id) ?? []).map((c) => position(c, depth + 1))
    const x = xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : next++ * STEP
    positions.set(n.id, { x, y: depth * LEVEL })
    return x
  }
  for (const root of children.get(0) ?? []) position(root, 0)
  return list.map((n) => ({ ...n, pos: positions.get(n.id)! }))
}
export function placeChild(nodes: Concept[], parent: Concept): Point {
  const y = parent.pos.y + LEVEL
  let i = 0
  while (true) {
    const x = parent.pos.x + (i % 2 === 0 ? -1 : 1) * Math.ceil(i / 2) * STEP
    if (!nodes.some((n) => Math.abs(n.pos.x - x) < WIDTH + 20 && Math.abs(n.pos.y - y) < HEIGHT + 28))
      return { x, y }
    i++
  }
}

// Narrow screens use a depth-first outline. Store mobile drag offsets separately
// so a phone edit never changes the placement of a desktop presentation.
export const COMPACT_WIDTH = 270,
  COMPACT_HEIGHT = 88
export function outline(nodes: Concept[]): Concept[] {
  const children = new Map<number, Concept[]>()
  nodes.forEach((n) => {
    const p = n.parent ?? 0
    if (!children.has(p)) children.set(p, [])
    children.get(p)!.push(n)
  })
  const result: Concept[] = []
  function visit(n: Concept, depth: number) {
    const offset = n.offset ?? { x: 0, y: 0 }
    const pos = { x: depth * 42 + offset.x, y: result.length * (COMPACT_HEIGHT + 19) + offset.y }
    result.push({ ...n, pos })
    for (const c of children.get(n.id) ?? []) visit(c, depth + 1)
  }
  for (const n of children.get(0) ?? []) visit(n, 0)
  return result
}
