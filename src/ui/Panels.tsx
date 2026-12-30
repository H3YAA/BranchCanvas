import { useEffect, useState } from 'react'
import {
  SlidersHorizontal,
  CircleDollarSign,
  PersonStanding,
  Shapes,
  RotateCcw,
  FolderOpen,
  Plus,
  Star,
  NotebookText,
  PanelRightClose,
  ClipboardList,
  Check,
  Package,
  FileText,
  Scale,
  History,
  GitBranch,
  Layers,
  Info,
  BookOpen,
  ChevronDown,
} from 'lucide-react'
import { useStudio, Badge, IconBtn, StarBtn, Budget, Materials, Section } from './Common.tsx'
import { defaults, type Settings } from '../domain/generator.ts'
import { products } from '../domain/catalog.ts'
import { selected } from '../domain/model.ts'

const controls = [
  {
    field: 'cost',
    name: 'Cost target',
    min: 10,
    max: 100,
    low: '$10',
    high: '$100',
    Icon: CircleDollarSign,
  },
  {
    field: 'ergo',
    name: 'Ergonomic priority',
    min: 1,
    max: 10,
    low: 'Low',
    high: 'High',
    Icon: PersonStanding,
  },
  {
    field: 'complexity',
    name: 'Form complexity',
    min: 1,
    max: 10,
    low: 'Simple',
    high: 'Complex',
    Icon: Shapes,
  },
] as const
function Sliders() {
  const { w, send, toast } = useStudio()
  const [local, setLocal] = useState(w.settings)
  useEffect(() => setLocal(w.settings), [w.settings])
  const save = (s: Settings) => {
    if (Object.keys(s).some((k) => s[k as keyof Settings] !== w.settings[k as keyof Settings]))
      send({ type: 'settings', settings: s })
  }
  return (
    <section className="constraints">
      <div className="between section-title">
        <h2>
          <SlidersHorizontal />
          Constraints
        </h2>
        <IconBtn
          label="Reset constraints"
          onClick={() => {
            setLocal(defaults)
            save(defaults)
            toast('Constraints reset to $40, 5 and 5')
          }}
        >
          <RotateCcw />
        </IconBtn>
      </div>
      {controls.map(({ field, name, min, max, low, high, Icon }) => {
        const v = local[field]
        return (
          <label key={field} className="slider">
            <span className="between">
              <span className="row">
                <Icon size={16} />
                {name}
              </span>
              <output>
                {field === 'cost' ? (
                  '$' + v
                ) : (
                  <>
                    {v}
                    <span> / 10</span>
                  </>
                )}
              </output>
            </span>
            <input
              aria-label={name}
              type="range"
              min={min}
              max={max}
              value={v}
              style={{ '--percent': ((v - min) / (max - min)) * 100 + '%' } as React.CSSProperties}
              onChange={(e) => setLocal({ ...local, [field]: Number(e.target.value) })}
              onPointerUp={(e) => save({ ...local, [field]: Number(e.currentTarget.value) })}
              onKeyUp={() => save(local)}
              onBlur={() => save(local)}
              onPointerCancel={() => save(local)}
            />
            <span className="between range-labels">
              <span>{low}</span>
              <span>{high}</span>
            </span>
          </label>
        )
      })}
      <div className="note">
        <Info />
        Applies to the next concept.
      </div>
    </section>
  )
}
export function LeftPanel() {
  const { project, w, show, pick } = useStudio()
  const stars = w.nodes.filter((n) => n.starred)
  return (
    <div className="left-panel">
      <div className="panel-scroll">
        <section className="brief">
          <div className="between section-title">
            <h2>
              <NotebookText />
              Design brief
            </h2>
            <IconBtn label="All briefs" onClick={() => show('projects')}>
              <FolderOpen />
            </IconBtn>
          </div>
          <p>{project.brief}</p>
          <button className="btn secondary full" onClick={() => show('new')}>
            <Plus />
            New brief
          </button>
        </section>
        <Sliders />
        <section className="stars">
          <div className="section-title between">
            <h2>
              <Star />
              Starred
            </h2>
            <span className="count">{stars.length}</span>
          </div>
          {stars.length ? (
            stars.map((n) => (
              <button key={n.id} className="star-link" onClick={() => pick(n.id, true)}>
                <Star fill="currentColor" size={15} />
                <span>{n.name}</span>
                <span className="num">N{n.id}</span>
              </button>
            ))
          ) : (
            <p className="helper">Star a concept to keep it here.</p>
          )}
        </section>
      </div>
      <div className="footer-left">
        <button className="text-btn" onClick={() => show('demo')}>
          <BookOpen />
          Load demo example
        </button>
        <IconBtn label="Reset workspace" onClick={() => show('reset')}>
          <History />
        </IconBtn>
      </div>
    </div>
  )
}
export function Inspector({ collapse }: { collapse?: () => void }) {
  const { w, show, pick } = useStudio()
  const n = selected(w)
  return (
    <div className="inspector">
      {collapse && (
        <div className="between inspector-title">
          <h2>
            <Layers />
            Concept inspector
          </h2>
          <IconBtn label="Collapse inspector" onClick={collapse}>
            <PanelRightClose />
          </IconBtn>
        </div>
      )}
      {n ? (
        <>
          <div className="panel-scroll" key={n.id}>
            <section className={'inspector-head ' + n.focus}>
              <div className="row">
                <span className="num">N{n.id}</span>
                <Badge focus={n.focus} />
                <div className="push">
                  <StarBtn n={n} />
                </div>
              </div>
              <h1>{n.name}</h1>
              <p>{n.description}</p>
              {n.parent && (
                <button className="parent-link" onClick={() => pick(n.parent!)}>
                  <GitBranch />
                  From N{n.parent} · {w.nodes.find((x) => x.id === n.parent)?.name}
                </button>
              )}
            </section>
            <Section title="Key features" icon={<ClipboardList />}>
              <ul className="features">
                {n.features.map((f) => (
                  <li key={f}>
                    <Check />
                    {f}
                  </li>
                ))}
              </ul>
            </Section>
            <Section title="Bill of materials" icon={<Package />}>
              <Materials n={n} />
              <Budget n={n} />
            </Section>
            <section className="trade">
              <h3>
                <Scale />
                Trade-off
              </h3>
              <p>{n.tradeoff}</p>
            </section>
          </div>
          <div className="inspector-footer">
            <button className="btn secondary full" onClick={() => show('spec')}>
              <FileText />
              Full specification
            </button>
            <div className="helper">Illustrative estimates · Unvalidated</div>
          </div>
        </>
      ) : (
        <div className="empty-inspector">
          <Layers size={28} />
          Generate a concept to inspect its features and cost.
        </div>
      )}
    </div>
  )
}
export function MobileBar() {
  const { project, w, show } = useStudio()
  return (
    <div className="mobile-bar">
      <button onClick={() => show('settings')}>
        <SlidersHorizontal size={16} />
        {products[project.product][0]}
        <ChevronDown size={14} />
      </button>
      <button onClick={() => show('inspector')} disabled={!w.selected}>
        <Layers size={16} />
        Inspector
      </button>
    </div>
  )
}
