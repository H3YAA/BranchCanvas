import { useId } from 'react'
import type { Product, Focus } from '../domain/catalog.ts'

type V = [number, number, number]
type Face = { v: V[]; role: string; width?: number }
const sum = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const project = ([x, y, z]: V) => [0.86 * x + 0.67 * y, 0.265 * x - 0.399 * y - 0.95 * z]
const corners = (x: number, y: number, w: number, d: number, r: number) => [
  [x + r, y],
  [x + w - r, y],
  [x + w, y + r],
  [x + w, y + d - r],
  [x + w - r, y + d],
  [x + r, y + d],
  [x, y + d - r],
  [x, y + r],
]
// Orthographic engineering diagrams. Geometry is schematic, not to scale.
function geometry(focus: Focus) {
  const faces: Face[] = []
  const face = (v: V[], role: string, width?: number) => faces.push({ v, role, width })
  const line = (v: V[], role = 'edge', width = 0.75) => face(v, role, width)
  function slab(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    slope = 0,
    r = 2,
    shade = 'top'
  ) {
    const q = corners(x, y, w, d, Math.min(r, w / 3, d / 3)).map(
      ([a, b]): V => [a, b, z + (b - y) * slope]
    )
    const t = q.map((p) => sum(p, [0, 0, h]))
    for (const i of [7, 0, 1, 2, 3]) {
      const j = (i + 1) % q.length
      face([q[i], q[j], t[j], t[i]], i === 0 ? 'side' : 'end')
    }
    face(t, shade)
    line(t.slice(0, 3))
  }
  function beam(x: number, a: number, b: number, c: number, d: number, w: number, t: number) {
    const len = Math.hypot(c - a, d - b)
    const dy = ((-(d - b) / len) * t) / 2,
      dz = (((c - a) / len) * t) / 2
    const q: V[] = [
      [x, a - dy, b - dz],
      [x, c - dy, d - dz],
      [x, c + dy, d + dz],
      [x, a + dy, b + dz],
    ]
    const r = q.map((p) => sum(p, [w, 0, 0]))
    for (const i of [0, 3, 2]) {
      const j = (i + 1) % 4
      face([q[i], r[i], r[j], q[j]], i === 2 ? 'side' : 'end')
    }
    face(r, 'top')
    line([r[3], r[2]])
    for (const [y, z] of [
      [a, b],
      [c, d],
    ]) {
      for (const radius of [t * 0.39, t * 0.16]) {
        face(
          Array.from(
            { length: 14 },
            (_, i): V => [
              x + w,
              y + Math.cos((i * Math.PI) / 7) * radius,
              z + Math.sin((i * Math.PI) / 7) * radius,
            ]
          ),
          radius > t * 0.25 ? 'dark' : 'side',
          0.55
        )
      }
    }
  }
  function slot(x: number, y: number, z: number, slope: number, w: number, d: number) {
    const pts = corners(x, y, w, d, Math.min(w / 2, d / 2)).map(([a, b]): V => [a, b, z + slope * b])
    face(pts, 'dark', 0.4)
    line(pts.slice(3, 6), 'edge', 0.55)
  }
  function platform(z: number, s: number, kind: number) {
    slab(0, 0, z - 3, 104, 71, 3, s, 4)
    if (kind === 1) {
      for (const x of [19, 56]) for (let j = 0; j < 5; j++) slot(x, 16 + j * 7, z, s, 28, 3.1)
    } else if (kind === 2) {
      for (let j = 0; j < 9; j++) slot(19 + j * 8, 18 + (j % 2) * 4, z, s, 3.2, 30)
    } else {
      for (const y of [21, 33, 45]) slot(16, y, z, s, 72, 5)
    }
    for (const x of [5, 87]) {
      for (const y of [5, 59]) slot(x, y, z, s, 12, 6)
      slab(x, -1, z - 1, 12, 3.4, 8, 0, 0.8)
      slab(x - 0.2, -1.2, z + 6, 12.4, 3.7, 1.6, 0, 0.8, 'dark')
    }
  }
  switch (focus) {
    case 'Portability':
      for (const x of [0, 85]) {
        slab(x, -2, 0, 13, 89, 4, 0, 2)
        for (let j = 0; j < 6; j++) slot(x + 2, 42 + j * 6, 4, 0, 9, 2)
        if (x === 0) {
          slab(4, 8, 3, 88, 6, 3, 0, 2)
          face(
            [
              [6, 73, 4],
              [9, 78, 4],
              [96, 17, 4],
              [93, 12, 4],
            ],
            'side'
          )
          face(
            [
              [8, 16, 4],
              [12, 11, 4],
              [95, 73, 4],
              [92, 78, 4],
            ],
            'top'
          )
          slab(46, 40, 4, 10, 8, 1, 0, 3)
        }
        beam(x + 2, 49, 5, 63, 38, 7, 5.5)
        beam(x + 1, 2, 6, 78, 46, 11, 5)
        for (const y of [12, 61]) slot(x + 2, y, 8, 0.53, 9, 16)
        slab(x, 0, 4, 13, 4, 13, 0, 1)
        slab(x - 0.2, -0.2, 16, 13.4, 4.4, 3, 0, 1, 'dark')
      }
      break
    case 'Stability':
      slab(-5, 0, 0, 114, 9, 4)
      slab(-5, 64, 0, 114, 9, 4)
      for (const x of [2, 94]) {
        slab(x, 1, 3, 8, 72, 5)
        beam(x, 6, 6, 62, 46, 7, 7)
        beam(x, 69, 6, 62, 46, 8, 8)
        beam(x, 7, 6, 10, 21, 8, 7)
      }
      platform(21, 0.46, 3)
      break
    case 'Economy':
      for (const x of [5, 90]) {
        beam(x, 4, 3, 71, 36, 8, 7)
        slab(x, 0, 0, 8, 75, 4)
        beam(x, 66, 3, 66, 34, 8, 8)
        if (x === 5) slab(8, 48, 8, 86, 6, 12)
        slab(x, -3, 0, 8, 5, 15)
      }
      break
    case 'Ergonomics':
      slab(0, 3, 0, 104, 69, 4, 0, 4)
      for (const x of [7, 86]) slot(x, 10, 4, 0, 10, 53)
      for (const x of [13, 76]) {
        slab(x - 1, 42, 4, 18, 20, 4)
        beam(x, 52, 8, 27, 34, 15, 11)
        beam(x + 2, 34, 27, 16, 46, 11, 8)
        beam(x + 5, 16, 45, 54, 54, 8, 7)
      }
      platform(46, 0.265, 2)
      break
    default:
      slab(2, 3, 0, 100, 66, 4, 0, 4)
      for (const x of [9, 82]) {
        for (let j = 0; j < 5; j++) slot(x, 32 + j * 6, 4, 0, 12, 2.7)
        beam(x, 55, 6, 16, 29, 11, 6)
        beam(x + 1, 16, 29, 58, 43, 9, 6)
      }
      platform(30, 0.29, 1)
  }
  return faces
}
const diagrams = Object.fromEntries(
  ['Balanced', 'Ergonomics', 'Stability', 'Portability', 'Economy'].map((f) => {
    const faces = geometry(f as Focus)
    const coords = faces.map((face) => face.v.map(project))
    const all = coords.flat()
    const xs = all.map((x) => x[0]),
      ys = all.map((x) => x[1])
    const x = Math.min(...xs),
      y = Math.min(...ys)
    const w = Math.max(...xs) - x,
      h = Math.max(...ys) - y
    return [
      f,
      {
        box: [x - 5, y - 5, w + 10, h + 10].join(' '),
        faces: faces.map((q, i) => ({
          role: q.role,
          width: q.width,
          points: coords[i].map((p) => p.map((v) => v.toFixed(2)).join(',')).join(' '),
        })),
      },
    ]
  })
)
export default function Sketch({ product, focus }: { product: Product; focus: Focus }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const d = diagrams[focus]
  const fill = (role: string) => (role === 'dark' ? 'var(--recess)' : 'url(#' + id + role + ')')
  const light = 'var(--line)'
  return (
    <svg
      className="sketch"
      aria-hidden="true"
      viewBox={product === 'stand' ? d.box : '0 0 180 114'}
      fill="none"
      stroke={light}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        {['top', 'side', 'end'].map((role, i) => (
          <linearGradient key={role} id={id + role} x1="0%" x2="90%" y1="0%" y2="70%">
            <stop offset="0%" stopColor="var(--shine)" stopOpacity={i === 0 ? 0.87 : 0.48} />
            <stop offset="40%" stopColor="var(--metal)" stopOpacity={i === 0 ? 1 : 0.76} />
            <stop offset="100%" stopColor="var(--recess)" stopOpacity={i === 0 ? 0.8 : 1} />
          </linearGradient>
        ))}
      </defs>
      {product === 'stand' ? (
        d.faces.map(({ role, points, width }, i) =>
          role === 'edge' ? (
            <polyline key={i} points={points} stroke="var(--shine)" strokeWidth={width} />
          ) : (
            <polygon key={i} points={points} fill={fill(role)} strokeWidth={width ?? 0.72} />
          )
        )
      ) : (
        <g fill={fill('top')} strokeWidth="1.3">
          {product === 'lamp' && (
            <>
              <ellipse cx="72" cy="101" rx={focus === 'Stability' ? 42 : 32} ry="9" />
              <ellipse cx="72" cy="97" rx="32" ry="8" />
              <path d="M68 95 42 49 91 9 98 12 49 51 76 94Z" />
              <path d="M74 94 49 50 97 12" fill="none" />
              <circle cx="46" cy="51" r="6" />
              <path d="M90 17 100 6 145 27 134 40 90 24Z" />
              <path d="M91 17 134 35 145 27M134 40V35" fill="none" />
              <path d="M94 26 133 43" stroke="currentColor" strokeWidth="3" />
            </>
          )}
          {product === 'bottle' && (
            <>
              <path d="M67 97V36Q67 29 76 21V13H104V21Q113 29 113 36V97C113 110 67 110 67 97Z" />
              <rect x="73" y="6" width="34" height="14" rx="5" />
              <ellipse cx="90" cy="8" rx="17" ry="4" />
              <path d="M67 38Q90 47 113 38M67 89Q90 98 113 89M76 44V84M104 44V84" fill="none" />
              {focus === 'Portability' &&
                Array.from({ length: 7 }, (_, i) => (
                  <ellipse key={i} cx="90" cy={46 + i * 6} rx="25" ry="4" />
                ))}
            </>
          )}
          {product === 'chair' && (
            <>
              <path d="M43 48 40 92 45 93 50 52M89 64 92 109 97 108 96 64M133 49 137 92 132 93 126 47M87 40V84L81 82V42" />
              <path d="M39 48 85 31 138 48 91 68Z" />
              <path d="M39 48V54L91 74 138 54V48L91 68Z" />
              <path d="M86 32 83 4 137 19 136 49Z" />
              <path d="M136 49 141 46 142 16 137 19ZM83 4 88 2 142 16 137 19Z" />
              <path d="M89 25 132 39M91 68V74" fill="none" />
            </>
          )}
          {product === 'pack' && (
            <>
              <rect x="78" y="4" width="23" height="20" rx="8" />
              <path d="M71 17Q118 4 124 37V88Q125 104 93 106L67 101Z" />
              <rect x="54" y="17" width="57" height="88" rx="17" />
              <path d="M60 60V40Q60 24 72 24H90Q106 25 106 46V60" fill="none" />
              <rect x="57" y="62" width="48" height="34" rx="7" />
              <path d="M59 70H102M110 56 124 51M97 70V77" fill="none" />
            </>
          )}
        </g>
      )}
    </svg>
  )
}
