import { useEffect, useRef, useState, type RefObject } from 'react'
import {
  GitBranch,
  Plus,
  ChevronDown,
  MessageSquare,
  Send,
  PanelRightOpen,
  Lightbulb,
} from 'lucide-react'
import { money, hints } from '../domain/generator.ts'
import { latest, selected } from '../domain/model.ts'
import { useStudio, IconBtn, Badge, StarBtn } from './Common.tsx'
import { HistoryControls, CompareButton, EmptySpace } from './Graph.tsx'
import Sketch from './Sketch.tsx'

export function Composer({ field }: { field: RefObject<HTMLTextAreaElement | null> }) {
  const { w, mode, show, send } = useStudio()
  const [text, setText] = useState('')
  const [choices, setChoices] = useState(false)
  const choicesRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!choices) return
    const hide = (ev: PointerEvent) => {
      if (!choicesRef.current?.contains(ev.target as Node)) setChoices(false)
    }
    const esc = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setChoices(false)
    }
    window.addEventListener('pointerdown', hide)
    window.addEventListener('keydown', esc)
    return () => {
      window.removeEventListener('pointerdown', hide)
      window.removeEventListener('keydown', esc)
    }
  }, [choices])
  const isGraph = mode === 'canvas'
  const target = isGraph ? selected(w) : latest(w)
  if (!target) return null
  function generate() {
    send({ type: 'generate', prompt: text })
    setText('')
    field.current?.blur()
  }
  return (
    <form
      className="composer"
      onSubmit={(e) => {
        e.preventDefault()
        generate()
      }}
    >
      <div className="prompt-line">
        <textarea
          ref={field}
          rows={1}
          maxLength={600}
          value={text}
          aria-label="Refinement"
          placeholder={isGraph ? 'Describe a new variation…' : 'How would you refine this concept?'}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              generate()
            }
          }}
        />
        <div className="suggest" ref={choicesRef}>
          <IconBtn
            label="Suggested refinements"
            aria-expanded={choices}
            onClick={() => {
              setChoices(!choices)
              if (!choices) send({ type: 'open', detail: 'suggestions' })
            }}
          >
            <Lightbulb />
          </IconBtn>
          {choices && (
            <div className="suggestions">
              <strong>Try a refinement</strong>
              {hints.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => {
                    setText(h)
                    setChoices(false)
                    field.current?.focus()
                  }}
                >
                  {h}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="between">
        {isGraph ? (
          <button type="button" className="from" onClick={() => show('parent')}>
            <GitBranch size={16} />
            <span>
              From N{target.id}
              <i> · {target.name}</i>
            </span>
            <ChevronDown size={14} />
          </button>
        ) : (
          <span className="from">
            <MessageSquare size={15} />
            Refining N{target.id}
          </span>
        )}
        <button className="btn primary" type="submit">
          {isGraph ? (
            <>
              <Plus />
              Add branch
            </>
          ) : (
            <>
              <Send />
              Refine
            </>
          )}
        </button>
      </div>
    </form>
  )
}

export function Chat({ onOpen }: { onOpen?: () => void }) {
  const { w, pick } = useStudio()
  const scroll = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const box = scroll.current!
    box.scrollTop = box.scrollHeight
  }, [w.nodes.length])
  useEffect(() => {
    const el = scroll.current?.querySelector('.chat-entry.active')
    if (el) el.scrollIntoView({ block: 'nearest' })
  }, [w.selected])
  return (
    <div className="chat">
      <div className="canvas-toolbar">
        <div className="floating tools">
          <HistoryControls />
        </div>
        <div className="row">
          <CompareButton />
          {onOpen && (
            <IconBtn className="floating" label="Show inspector" onClick={onOpen}>
              <PanelRightOpen />
            </IconBtn>
          )}
        </div>
      </div>
      <div className="chat-scroll" ref={scroll}>
        {!w.nodes.length && <EmptySpace />}
        {w.nodes.map((n) => (
          <div className={'chat-entry ' + n.focus + (w.selected === n.id ? ' active' : '')} key={n.id}>
            <p className="prompt">{n.prompt}</p>
            <div className="response" onClick={() => pick(n.id)}>
              <div className="row">
                <Badge focus={n.focus} />
                <span className="num">N{n.id}</span>
                <div className="push">
                  <StarBtn n={n} />
                </div>
              </div>
              <div className="response-main">
                <Sketch product={n.product} focus={n.focus} />
                <div>
                  <h2>{n.name}</h2>
                  <p>{n.description}</p>
                  <div className="between">
                    <span className={n.total > n.settings.cost * 100 ? 'warn' : 'price'}>
                      {money(n.total)} {n.total > n.settings.cost * 100 ? '· Over budget' : ''}
                    </span>
                    <button
                      className="text-btn"
                      onClick={(e) => {
                        e.stopPropagation()
                        pick(n.id, true)
                      }}
                    >
                      Inspect
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
