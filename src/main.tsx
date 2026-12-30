import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { CircleHelp, Download, ChevronDown, Workflow, MessageSquare, CircleAlert } from 'lucide-react'
import '@xyflow/react/dist/style.css'
import './style.css'
import { backend, createStudio, load, download, type Studio } from './client.ts'
import { current, initial, space, csv, type Action, type Mode } from './domain/model.ts'
import { StudioContext, IconBtn, Logo, type Popup } from './ui/Common.tsx'
import { LeftPanel, Inspector, MobileBar } from './ui/Panels.tsx'
import Graph from './ui/Graph.tsx'
import { Composer, Chat } from './ui/Workspace.tsx'
import { Dialogs } from './ui/Dialogs.tsx'

function App({ studio }: { studio: Studio }) {
  const { value, status, error } = useSyncExternalStore(studio.subscribe, studio.get)
  const { state } = value
  const { mode } = state
  const project = current(state),
    w = space(state)
  const [modal, setModal] = useState<Popup | null>(null)
  const [collapsed, setCollapsed] = useState(false)
  const [focusSignal, setSignal] = useState(0)
  const [message, setMessage] = useState('')
  const field = useRef<HTMLTextAreaElement>(null)
  const timer = useRef(0)
  function toast(msg: string) {
    window.clearTimeout(timer.current)
    setMessage(msg)
    timer.current = window.setTimeout(() => setMessage(''), 2450)
  }
  function send(action: Action) {
    try {
      studio.dispatch(action)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Unable to save this change.')
    }
  }
  function show(next: Popup | null) {
    if (next === 'spec' || next === 'help')
      send({ type: next === 'spec' ? 'inspect' : 'help', detail: next })
    else if (next) send({ type: 'open', detail: next })
    setModal(next)
  }
  function pick(id: number, inspect = false) {
    send({ type: 'select', id })
    setCollapsed(false)
    setSignal((s) => s + 1)
    setModal(window.innerWidth <= 980 && (inspect || modal !== 'parent') ? 'inspector' : null)
  }
  function branch(id: number) {
    send({ type: 'select', id })
    setSignal((s) => s + 1)
    setModal(null)
    requestAnimationFrame(() => field.current?.focus())
  }
  function save(format: 'json' | 'csv') {
    send({ type: 'export', detail: format })
    const events = studio.get().value.events.filter((e) => e.project === project.id)
    const name = 'branchcanvas-' + project.product + '-' + project.id
    if (format === 'json')
      download(
        name + '.json',
        JSON.stringify(
          {
            version: 1,
            generator: 'offline presets',
            currency: 'USD cents',
            note: 'Unvalidated illustrative estimates',
            activeMode: mode,
            project,
            events,
          },
          null,
          2
        ),
        'application/json'
      )
    else download(name + '-events.csv', csv(events), 'text/csv;charset=utf-8')
    setModal(null)
    toast('Exported ' + format.toUpperCase())
  }
  function switchView(next: Mode) {
    if (next !== mode) send({ type: 'mode', mode: next })
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (modal || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as Element)?.tagName)) return
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey ? w.redo.length : w.nodes.length) send({ type: e.shiftKey ? 'redo' : 'undo' })
      }
      if (e.key === '?') show('help')
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [w, modal])
  const onOpen = collapsed ? () => setCollapsed(false) : undefined
  return (
    <StudioContext.Provider value={{ project, mode, w, send, show, pick, branch, toast }}>
      <div className={'app' + (collapsed ? ' collapsed' : '')}>
        <header className="topbar">
          <div className="brand">
            <Logo />
            BranchCanvas
          </div>
          <nav className="switch" aria-label="Workspace view">
            <button aria-pressed={mode === 'chat'} onClick={() => switchView('chat')}>
              <MessageSquare />
              Linear Chat
            </button>
            <button aria-pressed={mode === 'canvas'} onClick={() => switchView('canvas')}>
              <Workflow />
              Spatial Canvas
            </button>
          </nav>
          <div className="top-actions">
            <button
              className="offline"
              title={
                'Offline presets · ' + (backend ? 'Local SQLite' : 'Browser storage') + ' · ' + status
              }
              onClick={() => show('help')}
            >
              <span />
              Offline demo
            </button>
            <span className="rule" />
            <button className="btn secondary export" aria-label="Export" onClick={() => show('export')}>
              <Download />
              <span>Export</span>
              <ChevronDown />
            </button>
            <IconBtn label="Help" onClick={() => show('help')}>
              <CircleHelp />
            </IconBtn>
          </div>
        </header>
        {(error || status === 'temporary') && (
          <div className="error">
            <CircleAlert size={16} />
            {error || 'Temporary session. Browser storage is unavailable.'} Changes are in memory only.{' '}
            <button onClick={() => show('export')}>Export</button>
          </div>
        )}
        <MobileBar />
        <main>
          <aside className="side-left">
            <LeftPanel />
          </aside>
          <div className="workspace" key={project.id + mode}>
            {mode === 'canvas' ? (
              <Graph onOpen={onOpen} focusSignal={focusSignal} />
            ) : (
              <Chat onOpen={onOpen} />
            )}
            <Composer field={field} />
          </div>
          {!collapsed && (
            <aside className="side-right">
              <Inspector collapse={() => setCollapsed(true)} />
            </aside>
          )}
        </main>
        {modal && <Dialogs key={modal} modal={modal} projects={state.projects} save={save} />}
        {message && (
          <div className="toast" role="status">
            {message}
          </div>
        )}
      </div>
    </StudioContext.Provider>
  )
}

const root = createRoot(document.getElementById('root')!)
load()
  .then((store) => root.render(<App studio={createStudio(store)} />))
  .catch(() => {
    if (!backend) root.render(<App studio={createStudio(initial(), true)} />)
    else
      root.render(
        <div className="boot-error">
          <Logo />
          <h2>Local studio unavailable</h2>
          <p>Check the local server and reload to reconnect to your saved briefs.</p>
          <button className="btn primary" onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      )
  })
