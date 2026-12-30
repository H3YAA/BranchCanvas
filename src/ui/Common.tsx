import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type ComponentProps,
} from 'react'
import {
  Star,
  X,
  CheckCircle2,
  Scale,
  Feather,
  PersonStanding,
  ShieldCheck,
  Coins,
  TriangleAlert,
  ChevronDown,
  Box,
} from 'lucide-react'
import type { Concept } from '../domain/generator.ts'
import { money } from '../domain/generator.ts'
import type { Focus } from '../domain/catalog.ts'
import type { Action, Project, Space, Mode } from '../domain/model.ts'
export type Popup =
  | 'new'
  | 'projects'
  | 'compare'
  | 'spec'
  | 'help'
  | 'reset'
  | 'demo'
  | 'settings'
  | 'inspector'
  | 'export'
  | 'parent'
export type ContextValue = {
  project: Project
  mode: Mode
  w: Space
  send: (a: Action) => void
  show: (modal: Popup | null) => void
  pick: (id: number, inspect?: boolean) => void
  branch: (id: number) => void
  toast: (text: string) => void
}
export const StudioContext = createContext<ContextValue>(null!)
export const useStudio = () => useContext(StudioContext)
export function Logo() {
  return (
    <svg width="31" height="31" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path
        d="M8 24V8M8 24C8 14 24 18 24 8"
        stroke="currentColor"
        strokeWidth="3.3"
        strokeLinecap="round"
      />
      <circle cx="8" cy="7" r="4.6" fill="currentColor" />
      <circle cx="24" cy="7" r="4.6" fill="currentColor" />
      <circle cx="8" cy="25" r="4.6" fill="currentColor" />
      <circle cx="24" cy="25" r="4.6" fill="none" stroke="currentColor" strokeWidth="2.7" />
    </svg>
  )
}
export function IconBtn({
  label,
  children,
  className = '',
  ...props
}: ComponentProps<'button'> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={'icon-btn ' + className}
      {...props}
    >
      {children}
    </button>
  )
}
export function StarBtn({ n }: { n: Concept }) {
  const { send } = useStudio()
  return (
    <IconBtn
      className={'star nodrag nopan ' + (n.starred ? 'is-star' : '')}
      label={(n.starred ? 'Unstar ' : 'Star ') + n.name}
      aria-pressed={n.starred}
      onClick={(e) => {
        e.stopPropagation()
        send({ type: 'star', id: n.id })
      }}
    >
      <Star size={17} fill={n.starred ? 'currentColor' : 'none'} />
    </IconBtn>
  )
}
export const focusIcon = {
  Balanced: Scale,
  Portability: Feather,
  Ergonomics: PersonStanding,
  Stability: ShieldCheck,
  Economy: Coins,
}
export function Badge({ focus }: { focus: Focus }) {
  const Symbol = focusIcon[focus]
  return (
    <span className={'badge ' + focus}>
      <Symbol size={14} strokeWidth={1.9} />
      {focus}
    </span>
  )
}
export function Budget({ n }: { n: Concept }) {
  const over = n.total - n.settings.cost * 100
  return (
    <div className={'budget ' + (over > 0 ? 'over' : '')}>
      <div className="between">
        <div>
          <strong>{money(n.total)}</strong>
          <span className="muted"> / &#36;{n.settings.cost}</span>
        </div>
        <span className="budget-state">
          {over > 0 ? (
            <>
              <TriangleAlert />
              {money(over)} over
            </>
          ) : (
            <>
              <CheckCircle2 />
              Within budget
            </>
          )}
        </span>
      </div>
      <div className="meter">
        <div style={{ width: Math.min(100, n.total / n.settings.cost) + '%' }} />
      </div>
    </div>
  )
}
export function Materials({ n }: { n: Concept }) {
  return (
    <div className="bom">
      {n.parts.map(([name, price]) => (
        <div className="between" key={name}>
          <span>{name}</span>
          <span>{money(price)}</span>
        </div>
      ))}
    </div>
  )
}
export function Modal({
  title,
  children,
  close,
  wide = false,
}: {
  title: string
  children: ReactNode
  close: () => void
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={wide ? 'wide-modal' : ''}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) {
          const box = ref.current!.getBoundingClientRect()
          if (
            e.clientX < box.left ||
            e.clientX > box.right ||
            e.clientY < box.top ||
            e.clientY > box.bottom
          )
            close()
        }
      }}
    >
      <div className="modal-title between">
        <h2>{title}</h2>
        <IconBtn label="Close" onClick={close}>
          <X />
        </IconBtn>
      </div>
      <div className="modal-body">{children}</div>
    </dialog>
  )
}
export function PickRow({
  n,
  onClick,
  active,
  children,
}: {
  n: Concept
  onClick: () => void
  active: boolean
  children?: ReactNode
}) {
  const Icon = focusIcon[n.focus] ?? Box
  return (
    <button
      type="button"
      className={'pick-row ' + n.focus + (active ? ' picked' : '')}
      aria-pressed={active}
      onClick={onClick}
    >
      <Icon size={17} className="accent" />
      <span className="num">N{n.id}</span>
      <strong>{n.name}</strong>
      <span className="push price">{money(n.total)}</span>
      {children}
    </button>
  )
}
export function Section({
  title,
  icon,
  children,
}: {
  title: string
  icon: ReactNode
  children: ReactNode
}) {
  const [visible, setVisible] = useState(true)
  return (
    <section className="expander">
      <button className="between" aria-expanded={visible} onClick={() => setVisible((v) => !v)}>
        <span className="row">
          {icon}
          {title}
        </span>
        <ChevronDown size={16} />
      </button>
      {visible && children}
    </section>
  )
}
