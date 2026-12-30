import {
  catalog,
  products,
  focuses,
  type Focus,
  type Part,
  type Product,
  type Recipe,
} from './catalog.ts'

export interface Settings {
  cost: number
  ergo: number
  complexity: number
}
export const defaults: Settings = { cost: 40, ergo: 5, complexity: 5 }
export interface Point {
  x: number
  y: number
}
export interface Concept extends Recipe {
  id: number
  parent: number | null
  prompt: string
  product: Product
  focus: Focus
  settings: Settings
  total: number
  starred: boolean
  pos: Point
  offset?: Point
  decisions: string[]
}
export const money = (amount: number) => '$' + (amount / 100).toFixed(2)
export function detectProduct(brief: string): Product | undefined {
  const rules: [Product, RegExp][] = [
    ['pack', /back\s*pack|rucksack|school\s*bag/i],
    ['chair', /chair|seating/i],
    ['bottle', /bottle|flask/i],
    ['lamp', /lamp|desk light|reading light/i],
    ['stand', /stand|laptop|notebook/i],
  ]
  return rules.find(([, re]) => re.test(brief))?.[0]
}
export function budget(text: string) {
  const m = text.match(
    /(?:\$\s*|\bUSD\s*|\bbudget(?: of| is)?\s+|\bunder\s+)(\d+(?:\.\d+)?)(?![\d.]*\d)|\b(\d+)\s*(?:USD|dollars)\b/i
  )
  return m ? Number(m[1] ?? m[2]) : undefined
}
export const hints = ['Make it portable', 'Improve ergonomics', 'Increase stability', 'Lower the cost']
const rules: [Focus, RegExp][] = [
  [
    'Economy',
    /cheap|affordable|lower (?:the )?(?:cost|price)|low[- ]cost|cost[- ]effective|budget[- ]friendly|econom|inexpensive|reduc\w* (?:the )?(?:cost|price)|simpl/i,
  ],
  ['Stability', /stabi|\bstable\b|strong|rigid|durab|reinforc|wobbl|robust|sturd|heavy.duty|brace/i],
  [
    'Portability',
    /portab|fold|light(?:er|weight| weight)|compact|travel|backpack.friendly|carry|collaps|smaller|less weight|reduce (?:the )?weight/i,
  ],
  ['Ergonomics', /ergo|comfort|adjust|height|posture|tilt|angle|wrist|grip|lumbar/i],
  ['Balanced', /balanc|standard|everyday/i],
]
function emphasis(prompt: string, s: Settings, parent?: Concept): Focus {
  const explicit = rules.find(([, re]) => re.test(prompt))
  if (explicit) return explicit[0]
  if (s.ergo >= 7) return 'Ergonomics'
  if (s.complexity <= 3 || s.cost <= 20) return 'Economy'
  if (s.complexity >= 8) return 'Stability'
  if (!parent) return 'Balanced'
  if (s.cost < parent.settings.cost) return 'Economy'
  if (s.ergo > parent.settings.ergo) return 'Ergonomics'
  return focuses[(focuses.indexOf(parent.focus) + 1) % focuses.length]
}
// Carry one physical detail over from the selected parent when switching strategies.
// All prompts in that path remain available in the specification, including unmatched requests.
const adaptations: Record<Product, Record<Focus, Part>> = {
  stand: {
    Balanced: ['Vented support strip', 170],
    Portability: ['Quick-fold hinge', 390],
    Ergonomics: ['Angle stops', 340],
    Stability: ['Wider foot pads', 210],
    Economy: ['Standard fasteners', 80],
  },
  lamp: {
    Balanced: ['Diffuser film', 150],
    Portability: ['Cable wrap', 110],
    Ergonomics: ['Dimmer switch', 300],
    Stability: ['Rubber base ring', 170],
    Economy: ['Standard switch', 80],
  },
  bottle: {
    Balanced: ['Spare gasket', 80],
    Portability: ['Carry clip', 140],
    Ergonomics: ['Grip band', 120],
    Stability: ['Non-slip sleeve', 170],
    Economy: ['Standard seal', 60],
  },
  chair: {
    Balanced: ['Seat liner', 450],
    Portability: ['Carry strap', 320],
    Ergonomics: ['Back cushion', 550],
    Stability: ['Non-slip glides', 195],
    Economy: ['Common hardware', 120],
  },
  pack: {
    Balanced: ['Device divider', 210],
    Portability: ['Carry loop', 130],
    Ergonomics: ['Strap padding', 280],
    Stability: ['Rigid insert', 220],
    Economy: ['Standard buckles', 95],
  },
}
export function generate(
  product: Product,
  prompt: string,
  settings: Settings,
  id: number,
  parent?: Concept
): Concept {
  const focus = emphasis(prompt, settings, parent)
  const r = catalog[product][focus]
  const parts = r.parts.slice()
  const features = r.features.slice()
  const decisions = [
    rules.some(([, re]) => re.test(prompt))
      ? 'The prompt matched the ' + focus.toLowerCase() + ' preset.'
      : parent
        ? 'No focus keyword matched. The next preset follows the controls and parent concept.'
        : 'The starting preset follows the selected constraints.',
  ]
  const add = (p: Part, why: string) => {
    if (parts.some(([name]) => name === p[0])) return
    parts.push(p)
    features.push(p[0])
    decisions.push(why + ' ' + p[0] + '.')
  }
  let name = r.name
  if (parent && parent.focus === focus) {
    name += ' Plus'
    add(adaptations[product][focus], 'Extra detail for the same focus:')
  } else if (parent && parent.focus !== 'Balanced') {
    add(adaptations[product][parent.focus], 'Carried over from N' + parent.id + ':')
  }
  if (settings.ergo >= 7) add(adaptations[product].Ergonomics, 'Higher ergonomic priority adds')
  if (settings.complexity >= 7) add(adaptations[product].Stability, 'Higher complexity allows')
  if (settings.complexity <= 3 && focus !== 'Economy')
    add(adaptations[product].Economy, 'Simpler assembly uses')
  if (settings.cost >= 60 && settings.complexity > 3)
    add(adaptations[product].Balanced, 'Higher cost target allows')
  const total = parts.reduce((n, [, cost]) => n + cost, 0)
  return {
    ...r,
    parts,
    features,
    name,
    decisions,
    settings: { ...settings },
    focus,
    product,
    prompt,
    total,
    parent: parent?.id ?? null,
    id,
    starred: false,
    pos: { x: 0, y: 0 },
  }
}
export function validateBrief(product: Product, text: string, amount: number) {
  if (
    typeof product !== 'string' ||
    !Object.hasOwn(products, product) ||
    !text.trim() ||
    text.length > 800
  )
    throw Error('Choose a product and enter a brief.')
  const parsed = budget(text)
  if (parsed !== undefined && parsed !== amount)
    throw Error('Match the cost target to the budget in your brief ($10–$100, whole dollars).')
}
