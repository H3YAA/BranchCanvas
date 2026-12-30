import { useState } from 'react'
import {
  Check,
  ChevronRight,
  Plus,
  FileJson,
  Sheet,
  FlaskConical,
  Star,
  Network,
  SlidersHorizontal,
  Archive,
  Square,
  SquareCheck,
  GitBranch,
} from 'lucide-react'
import { useStudio, Modal, Budget, Materials, Badge, PickRow, type Popup } from './Common.tsx'
import { Inspector, LeftPanel } from './Panels.tsx'
import { products, type Product } from '../domain/catalog.ts'
import { money, budget, detectProduct, defaults } from '../domain/generator.ts'
import { path, selected, type Project } from '../domain/model.ts'
import Sketch from './Sketch.tsx'
import { backend } from '../client.ts'

function NewBrief() {
  const { send, show, toast } = useStudio()
  const [brief, setBrief] = useState('')
  const [product, setProduct] = useState<Product>('stand')
  const [cost, setCost] = useState('40')
  const input = Number(cost)
  const amt = budget(brief)
  const problem =
    !Number.isInteger(input) || input < 10 || input > 100
      ? 'Set a whole-dollar cost target from $10 to $100.'
      : amt !== undefined && amt !== input
        ? 'Update the amount in your brief or match the cost target.'
        : ''
  function update(text: string, forced?: Product) {
    setBrief(text)
    const detected = forced ?? detectProduct(text)
    if (detected) setProduct(detected)
    const amount = budget(text)
    if (amount !== undefined) setCost(String(amount))
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!brief.trim() || problem) return
        send({ type: 'new', brief, product, settings: { ...defaults, cost: input } })
        show(null)
        toast('New brief created in both workspaces')
      }}
    >
      <p className="intro">
        Choose a product preset, then describe who it’s for. Your current brief stays saved.
      </p>
      <div className="pills">
        {(Object.keys(products) as Product[]).map((key) => (
          <button
            key={key}
            type="button"
            className={product === key ? 'active' : ''}
            onClick={() => update(products[key][1], key)}
          >
            {products[key][0]}
          </button>
        ))}
      </div>
      <label className="field">
        Design brief
        <textarea
          rows={4}
          autoFocus
          value={brief}
          required
          maxLength={800}
          onChange={(e) => update(e.target.value)}
          placeholder="Design a lightweight laptop stand for students under $40…"
        />
      </label>
      <div className="form-row">
        <label className="field">
          Product preset
          <select value={product} onChange={(e) => setProduct(e.target.value as Product)}>
            {(Object.keys(products) as Product[]).map((key) => (
              <option key={key} value={key}>
                {products[key][0]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Cost target ($)
          <input
            type="number"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            min="10"
            max="100"
            required
          />
        </label>
      </div>
      {problem && <p className="warn">{problem}</p>}
      <p className="helper">
        This demo matches keywords to the selected product family. Other requirements stay in the brief
        for your review.
      </p>
      <div className="actions">
        <button type="button" className="btn secondary" onClick={() => show(null)}>
          Cancel
        </button>
        <button className="btn primary" disabled={!brief.trim() || !!problem}>
          <Plus />
          Create brief
        </button>
      </div>
    </form>
  )
}
function Spec() {
  const { w, project, pick } = useStudio()
  const n = selected(w)!
  const ancestry = path(w, n)
  return (
    <div className={'spec ' + n.focus}>
      <div className="spec-hero">
        <Sketch product={n.product} focus={n.focus} />
        <div>
          <Badge focus={n.focus} />
          <h2>{n.name}</h2>
          <span className="helper">
            N{n.id} · {products[n.product][0]}
          </span>
        </div>
      </div>
      <h3>Requirements and refinements</h3>
      <ol className="spec-path">
        {ancestry.map((c) => (
          <li key={c.id}>
            <button onClick={() => pick(c.id)}>N{c.id}</button>
            {c.prompt}
          </li>
        ))}
      </ol>
      <p className="helper">
        Only this path is inherited. Free-text requirements are recorded, not verified.
      </p>
      <h3>Saved constraints</h3>
      <p>
        ${n.settings.cost} target · Ergonomics {n.settings.ergo}/10 · Complexity {n.settings.complexity}
        /10
      </p>
      <h3>Mechanism</h3>
      <p>{n.description}</p>
      <h3>Materials</h3>
      <p>{n.materials}.</p>
      <h3>Key features</h3>
      <p>{n.features.join(' · ')}</p>
      <h3>Bill of materials</h3>
      <Materials n={n} />
      <Budget n={n} />
      <h3>Design risk</h3>
      <p>{n.tradeoff}</p>
      <h3>
        <FlaskConical />
        Proposed validation
      </h3>
      <p>{n.validate}</p>
      <h3>How this preset was chosen</h3>
      <p>{n.decisions.join(' ')}</p>
      <div className="notice">
        Offline illustration only. No physical tests, price checks or manufacturing validation have been
        performed.
      </div>
    </div>
  )
}
function Compare() {
  const { w, send, pick } = useStudio()
  const [ids, setIds] = useState<number[]>(() =>
    [
      ...new Set([
        w.selected!,
        ...w.nodes.filter((n) => n.starred).map((n) => n.id),
        ...w.nodes.map((n) => n.id),
      ]),
    ].slice(0, Math.min(3, w.nodes.length))
  )
  const [view, setView] = useState(false)
  const items = ids.map((id) => w.nodes.find((n) => n.id === id)!)
  if (!view)
    return (
      <>
        <div className="between">
          <p className="intro">Choose two to four concepts.</p>
          <span className="helper">{ids.length} of 4</span>
        </div>
        <div className="list">
          {w.nodes.map((n) => (
            <PickRow
              key={n.id}
              n={n}
              active={ids.includes(n.id)}
              onClick={() => {
                setIds((old) =>
                  old.includes(n.id)
                    ? old.filter((k) => k !== n.id)
                    : old.length >= 4
                      ? old
                      : [...old, n.id]
                )
              }}
            >
              {ids.includes(n.id) ? <SquareCheck /> : <Square />}
            </PickRow>
          ))}
        </div>
        <div className="actions">
          <button className="btn secondary" onClick={() => setIds([])}>
            Clear
          </button>
          <button
            disabled={ids.length < 2}
            className="btn primary"
            onClick={() => {
              setView(true)
              send({ type: 'compare', detail: ids.join(',') })
            }}
          >
            Compare {ids.length} concepts
          </button>
        </div>
      </>
    )
  return (
    <>
      <div className="table-wrap">
        <table className="comparison">
          <thead>
            <tr>
              <th>Concept</th>
              {items.map((n) => (
                <th key={n.id} className={n.focus}>
                  <Sketch product={n.product} focus={n.focus} />
                  <button className="text-btn" onClick={() => pick(n.id, true)}>
                    N{n.id} · {n.name}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th>Focus</th>
              {items.map((n) => (
                <td key={n.id}>
                  <Badge focus={n.focus} />
                </td>
              ))}
            </tr>
            <tr>
              <th>Estimate</th>
              {items.map((n) => (
                <td key={n.id}>
                  <strong>{money(n.total)}</strong> / &#36;{n.settings.cost}
                </td>
              ))}
            </tr>
            <tr>
              <th>Budget</th>
              {items.map((n) => (
                <td key={n.id} className={n.total > n.settings.cost * 100 ? 'warn' : 'good'}>
                  {money(Math.abs(n.settings.cost * 100 - n.total))}
                  {n.total > n.settings.cost * 100 ? ' over' : ' left'}
                </td>
              ))}
            </tr>
            <tr>
              <th>Approach</th>
              {items.map((n) => (
                <td key={n.id}>{n.description}</td>
              ))}
            </tr>
            <tr>
              <th>Features</th>
              {items.map((n) => (
                <td key={n.id}>{n.features.join(' · ')}</td>
              ))}
            </tr>
            <tr>
              <th>Materials</th>
              {items.map((n) => (
                <td key={n.id}>{n.materials}</td>
              ))}
            </tr>
            <tr>
              <th>Trade-off</th>
              {items.map((n) => (
                <td key={n.id}>{n.tradeoff}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <div className="actions">
        <button className="btn secondary" onClick={() => setView(false)}>
          Change selection
        </button>
      </div>
    </>
  )
}
const titles: Record<Popup, string> = {
  new: 'New design brief',
  projects: 'Saved briefs',
  help: 'Using BranchCanvas',
  spec: 'Full specification',
  reset: 'Reset workspace?',
  demo: 'Load demo example',
  settings: 'Workspace',
  inspector: 'Concept inspector',
  export: 'Export project',
  compare: 'Compare concepts',
  parent: 'Branch from a concept',
}
export function Dialogs({
  modal,
  projects,
  save,
}: {
  modal: Popup
  projects: Project[]
  save: (format: 'json' | 'csv') => void
}) {
  const { show, w, send, pick, mode, project, toast } = useStudio()
  const close = () => show(null)
  return (
    <Modal title={titles[modal]} close={close} wide={modal === 'compare'}>
      {modal === 'new' && <NewBrief />}
      {modal === 'projects' && (
        <>
          <div className="list">
            {[...projects].reverse().map((p) => (
              <button
                key={p.id}
                className={'brief-row ' + (p.id === project.id ? 'picked' : '')}
                onClick={() => {
                  send({ type: 'project', id: p.id })
                  close()
                }}
              >
                <span className="between">
                  <strong>
                    {products[p.product][0]} · #{p.id}
                  </strong>
                  {p.id === project.id && <Check size={16} />}
                </span>
                <span>{p.brief}</span>
                <small>
                  {p.canvas.nodes.length} on canvas · {p.chat.nodes.length} in chat
                </small>
              </button>
            ))}
          </div>
          <div className="actions">
            <button className="btn primary" onClick={() => show('new')}>
              <Plus />
              New brief
            </button>
          </div>
        </>
      )}
      {modal === 'spec' && <Spec />}
      {modal === 'compare' && <Compare />}
      {modal === 'parent' && (
        <div className="list">
          {w.nodes.map((n) => (
            <PickRow key={n.id} n={n} active={w.selected === n.id} onClick={() => pick(n.id)}>
              {w.selected === n.id && <Check size={17} />}
            </PickRow>
          ))}
        </div>
      )}
      {modal === 'settings' && <LeftPanel />}
      {modal === 'inspector' && <Inspector />}
      {modal === 'export' && (
        <>
          <p className="intro">
            Download the current brief with both workspaces. Files stay on this device.
          </p>
          <button className="export-row" onClick={() => save('json')}>
            <FileJson />
            <span>
              <strong>Workspace JSON</strong>
              <small>Concepts, positions, settings and history</small>
            </span>
            <ChevronRight />
          </button>
          <button className="export-row" onClick={() => save('csv')}>
            <Sheet />
            <span>
              <strong>Interaction CSV</strong>
              <small>Timestamped actions across chat and canvas</small>
            </span>
            <ChevronRight />
          </button>
          <div className="notice">
            Exports can include your brief and design activity. Review the files before sharing them.
          </div>
        </>
      )}
      {modal === 'reset' && (
        <>
          <p>
            This clears the concepts, stars and undo history in{' '}
            <strong>{mode === 'canvas' ? 'Spatial Canvas' : 'Linear Chat'}</strong> for this brief. The
            other view, saved briefs and interaction log stay intact.
          </p>
          <div className="actions">
            <button className="btn secondary" onClick={close}>
              Cancel
            </button>
            <button
              className="btn destructive"
              onClick={() => {
                send({ type: 'reset' })
                close()
                toast('Workspace reset')
              }}
            >
              Reset workspace
            </button>
          </div>
        </>
      )}
      {modal === 'demo' && (
        <>
          <p>
            Open a fresh $40 laptop stand example with three independent branches. You can return to your
            existing work through Saved briefs.
          </p>
          <div className="actions">
            <button className="btn secondary" onClick={close}>
              Cancel
            </button>
            <button
              className="btn primary"
              onClick={() => {
                send({ type: 'demo' })
                close()
                toast('Demo example loaded')
              }}
            >
              Load example
            </button>
          </div>
        </>
      )}
      {modal === 'help' && (
        <div className="help">
          <p className="intro">
            BranchCanvas is a local product ideation demo. It uses five product families and preset
            rules. No AI service or internet connection is used.
          </p>
          <h3>
            <Network />
            Spatial Canvas
          </h3>
          <p>
            Select a concept or use its plus button. Describe a variation and choose Add branch. Click
            the same parent again to explore another direction. Drag cards to rearrange them or use
            Auto-arrange.
          </p>
          <h3>
            <GitBranch />
            Linear Chat
          </h3>
          <p>
            Inspect any response. New messages always refine the latest concept. Each view has its own
            history, stars and constraints.
          </p>
          <h3>
            <SlidersHorizontal />
            Steering the next idea
          </h3>
          <p>
            Try “fold for travel”, “improve stability”, “more ergonomic” or “make it cheaper”. Presets
            prioritise matching terms. Unmatched prompts use slider settings or cycle through variations.
            Use the cost slider to change the budget. Selecting another canvas node restores its saved
            constraints.
          </p>
          <h3>
            <Star />
            Compare and revisit
          </h3>
          <p>
            Star a concept to pin it. Select Compare to see up to four concepts. Undo and redo generation
            with Ctrl/⌘ Z and Shift Ctrl/⌘ Z. Press Enter in the prompt to generate.
          </p>
          <h3>
            <Archive />
            Your work
          </h3>
          <p>
            Open the folder beside Design brief for saved projects. This copy stores actions and concepts
            in {backend ? 'SQLite on the local server' : 'this browser on this device'}. Export the
            current project as JSON or download its events as CSV.
          </p>
          <div className="notice">
            Costs, diagrams and mechanisms are illustrative. No suggested design has been physically
            tested.
          </div>
        </div>
      )}
    </Modal>
  )
}
