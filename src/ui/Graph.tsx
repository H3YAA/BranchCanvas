import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  ReactFlow,
  ReactFlowProvider,
  Handle,
  Position,
  Background,
  BackgroundVariant,
  useReactFlow,
  useNodesState,
  useOnViewportChange,
  BaseEdge,
  type EdgeProps,
  type Edge,
  type Node,
  type NodeProps,
  type Viewport,
} from '@xyflow/react'
import {
  Plus,
  Minus,
  Maximize,
  MousePointer2,
  Hand,
  Undo2,
  Redo2,
  Network,
  Columns2,
  TriangleAlert,
  PanelRightOpen,
} from 'lucide-react'
import { WIDTH, HEIGHT, outline, COMPACT_WIDTH, COMPACT_HEIGHT } from '../domain/layout.ts'
import { money, type Concept } from '../domain/generator.ts'
import { selected, path } from '../domain/model.ts'
import { useStudio, Badge, StarBtn, IconBtn } from './Common.tsx'
import Sketch from './Sketch.tsx'

type CardNode = Node<{ n: Concept; active: boolean; compact: boolean }, 'concept'>
const ConceptCard = memo(function ConceptCard({ data }: { data: NodeProps<CardNode>['data'] }) {
  const { n, active, compact } = data
  const { branch } = useStudio()
  const over = n.total > n.settings.cost * 100
  return (
    <article className={'concept-card ' + n.focus + (active ? ' active' : '')}>
      <Handle
        position={compact ? Position.Left : Position.Top}
        type="target"
        isConnectable={false}
        className={n.parent ? '' : 'hidden-handle'}
      />
      <div className="between">
        <Badge focus={n.focus} />
        <StarBtn n={n} />
      </div>
      <div className="picture">
        <Sketch product={n.product} focus={n.focus} />
      </div>
      <h3>{n.name}</h3>
      <div className="between card-meta">
        <span className={'price ' + (over ? 'warn' : '')}>
          {money(n.total)}
          {over && <TriangleAlert size={14} aria-label="Over budget" />}
        </span>
        <span className="num">N{n.id}</span>
      </div>
      <Handle position={Position.Bottom} type="source" isConnectable={false} className="hidden-handle" />
      <button
        className="node-plus nodrag nopan"
        aria-label={'Branch from N' + n.id}
        title={'Branch from N' + n.id}
        onClick={(e) => {
          e.stopPropagation()
          branch(n.id)
        }}
      >
        <Plus size={15} strokeWidth={2.3} />
      </button>
    </article>
  )
})
const nodeTypes = { concept: ConceptCard }
function BranchEdge({ sourceX: x, sourceY: y, targetX: a, targetY: b, id, style }: EdgeProps) {
  const m = (y + b) / 2 + 3,
    sign = Math.sign(a - x)
  const r = Math.min(14, Math.abs(x - a) / 2, Math.max(0, (b - y) / 2 - 4))
  const line =
    b - y > 10
      ? 'M' +
        x +
        ',' +
        y +
        ' V' +
        (m - r) +
        ' Q' +
        x +
        ',' +
        m +
        ' ' +
        (x + sign * r) +
        ',' +
        m +
        ' H' +
        (a - sign * r) +
        ' Q' +
        a +
        ',' +
        m +
        ' ' +
        a +
        ',' +
        (m + r) +
        ' V' +
        b
      : 'M' + x + ',' + y + ' C' + x + ',' + (y + 92) + ' ' + a + ',' + (b - 92) + ' ' + a + ',' + b
  return <BaseEdge id={id} path={line} style={style} />
}
function OutlineEdge({ sourceX: x, sourceY: y, targetX: a, targetY: b, id, style }: EdgeProps) {
  const line =
    a > x + 10 && b > y + 10
      ? 'M' + x + ',' + y + ' V' + (b - 10) + ' Q' + x + ',' + b + ' ' + (x + 10) + ',' + b + ' H' + a
      : 'M' + x + ',' + y + ' C' + x + ',' + (y + 58) + ' ' + (a - 58) + ',' + b + ' ' + a + ',' + b
  return <BaseEdge id={id} path={line} style={style} />
}
const edgeTypes = { branch: BranchEdge, outline: OutlineEdge }
export function HistoryControls() {
  const { send, w } = useStudio()
  return (
    <>
      <IconBtn label="Undo generation" disabled={!w.nodes.length} onClick={() => send({ type: 'undo' })}>
        <Undo2 />
      </IconBtn>
      <IconBtn label="Redo generation" disabled={!w.redo.length} onClick={() => send({ type: 'redo' })}>
        <Redo2 />
      </IconBtn>
    </>
  )
}
export function CompareButton() {
  const { w, show } = useStudio()
  return (
    <button
      className="floating compare-btn"
      disabled={w.nodes.length < 2}
      onClick={() => show('compare')}
      title="Compare concepts"
    >
      <Columns2 />
      Compare
    </button>
  )
}
export function EmptySpace() {
  const { send, project, show } = useStudio()
  return (
    <div className="empty-space">
      <Network size={35} />
      <h2>Start with a concept</h2>
      <p>{project.brief}</p>
      <button className="btn primary" onClick={() => send({ type: 'generate', prompt: '' })}>
        <Plus />
        Generate concept
      </button>
      <button className="text-btn" onClick={() => show('new')}>
        New brief
      </button>
    </div>
  )
}
function GraphBody({ onOpen, focusSignal }: { onOpen?: () => void; focusSignal: number }) {
  const { w, send, pick } = useStudio()
  const [pan, setPan] = useState(false)
  const [autoFit, setAutoFit] = useState(0)
  const [zoom, setZoom] = useState(1)
  const el = useRef<HTMLDivElement>(null)
  const { setViewport, getViewport, zoomTo } = useReactFlow()
  const [size, setSize] = useState([0, 0])
  const [nodes, setNodes, onNodesChange] = useNodesState<CardNode>([])
  useLayoutEffect(() => {
    const box = el.current!
    const resize = () => setSize([box.clientWidth, box.clientHeight])
    resize()
    const obs = new ResizeObserver(resize)
    obs.observe(box)
    return () => obs.disconnect()
  }, [])
  const [width, height] = size
  const compact = width < 560
  const list = useMemo(() => (compact ? outline(w.nodes) : w.nodes), [compact, w.nodes])
  const cardWidth = compact ? COMPACT_WIDTH : WIDTH,
    cardHeight = compact ? COMPACT_HEIGHT : HEIGHT
  const currentNode = list.find((n) => n.id === w.selected)
  useLayoutEffect(
    () =>
      setNodes(
        list.map((n) => ({
          id: String(n.id),
          type: 'concept',
          position: n.pos,
          data: { n, active: w.selected === n.id, compact },
          width: cardWidth,
          height: cardHeight,
          ariaLabel: 'N' + n.id + ' ' + n.name + ' ' + money(n.total),
          zIndex: n.id === w.selected ? 3 : 1,
        }))
      ),
    [list, w.selected, setNodes, compact, cardWidth, cardHeight]
  )
  const edges = useMemo<Edge[]>(() => {
    const current = selected(w)
    const parents = current ? path(w, current).map((n) => n.id) : []
    return w.nodes
      .filter((n) => n.parent)
      .map((n) => {
        const active = parents.includes(n.id)
        return {
          id: 'to' + n.id,
          type: compact ? 'outline' : 'branch',
          source: String(n.parent),
          target: String(n.id),
          selectable: false,
          zIndex: active ? 1 : 0,
          style: { stroke: active ? '#b7a1f8' : '#666572', strokeWidth: active ? 2.3 : 1.7 },
        }
      })
  }, [w.nodes, w.selected, compact])
  function focus(full: boolean, duration: number, onlyCurrent = false) {
    if (!w.nodes.length || !width || !height) return
    const left = Math.min(...list.map((n) => n.pos.x)),
      top = Math.min(...list.map((n) => n.pos.y))
    const right = Math.max(...list.map((n) => n.pos.x)) + cardWidth + (compact ? 14 : 0),
      bottom = Math.max(...list.map((n) => n.pos.y)) + cardHeight + (compact ? 0 : 13)
    const small = width < 600
    const padding = small ? 10 : Math.min(32, width * 0.035)
    const topSpace = height < 535 ? 54 : 65
    const spaceBelow = height < 540 ? 132 : height < 695 ? 158 : 178
    const fieldH = Math.max(140, height - spaceBelow - topSpace)
    const ideal = Math.min((width - 2 * padding) / (right - left), fieldH / (bottom - top), 1.09)
    const n = currentNode
    let x = (right + left) / 2,
      y = (top + bottom) / 2
    let z = Math.max(0.05, ideal)
    if (n && (onlyCurrent || (!full && ideal < (small ? 0.7 : 0.64)))) {
      z = onlyCurrent ? Math.max(getViewport().zoom, 0.76) : small ? 0.8 : 0.78
      x = n.pos.x + cardWidth / 2
      y = n.pos.y + cardHeight / 2
      if ((bottom - top) * z < fieldH) y = (top + bottom) / 2
      if ((right - left) * z < width - 2 * padding) x = (left + right) / 2
    }
    void setViewport({ x: width / 2 - x * z, y: topSpace + fieldH / 2 - y * z, zoom: z }, { duration })
  }
  const lastCount = useRef(0)
  const lastFit = useRef(0)
  const prevSignal = useRef(focusSignal)
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const panToNode = focusSignal !== prevSignal.current
      if (lastFit.current !== autoFit) {
        lastFit.current = autoFit
        focus(true, 220)
      } else if (panToNode) {
        prevSignal.current = focusSignal
        const n = currentNode,
          v = getViewport()
        if (n) {
          const x = n.pos.x * v.zoom + v.x,
            y = n.pos.y * v.zoom + v.y
          if (
            x < 0 ||
            y < 49 ||
            x + cardWidth * v.zoom > width ||
            y + cardHeight * v.zoom > height - 149
          )
            focus(false, 240, true)
        }
      } else focus(false, lastCount.current ? 230 : 0)
      lastCount.current = w.nodes.length
    })
    return () => cancelAnimationFrame(id)
  }, [width, height, w.nodes.length, focusSignal, autoFit])
  useOnViewportChange({ onChange: (v: Viewport) => setZoom(v.zoom) })
  const before = useRef(1)
  function changeZoom(target: number) {
    void zoomTo(target, { duration: 160 })
    send({ type: 'zoom', detail: Math.round(100 * target) + '%' })
  }
  function tool(p: boolean) {
    setPan(p)
    send({ type: 'tool', detail: p ? 'pan' : 'select' })
  }
  return (
    <div
      className={'graph ' + (pan ? 'panning ' : '') + (compact ? 'compact' : '')}
      ref={el}
      onKeyDown={(e) => {
        const card = e.target as HTMLElement
        if (card.classList.contains('react-flow__node') && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          if (card.dataset.id) pick(Number(card.dataset.id))
        }
      }}
    >
      <ReactFlow<CardNode>
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onNodeClick={(_, n) => pick(Number(n.id))}
        onNodeDragStop={(_, n) => send({ type: 'move', id: Number(n.id), pos: n.position, compact })}
        onNodeDoubleClick={(_, n) => pick(Number(n.id), true)}
        onMoveStart={(_, v) => {
          before.current = v.zoom
        }}
        onMoveEnd={(ev, v) => {
          if (ev)
            send({
              type: Math.abs(before.current - v.zoom) > 0.005 ? 'zoom' : 'pan',
              detail: Math.round(v.zoom * 100) + '%',
            })
        }}
        nodesDraggable={!pan}
        nodesConnectable={false}
        elementsSelectable={false}
        deleteKeyCode={null}
        zoomOnDoubleClick={false}
        minZoom={0.05}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        preventScrolling
        panOnDrag={true}
        colorMode="dark"
      >
        <Background gap={21} size={1.08} variant={BackgroundVariant.Dots} color="#393941" />
      </ReactFlow>
      <div className="canvas-toolbar">
        <div className="floating tools">
          <IconBtn
            label="Select and drag nodes"
            className={!pan ? 'chosen' : ''}
            aria-pressed={!pan}
            onClick={() => tool(false)}
          >
            <MousePointer2 />
          </IconBtn>
          <IconBtn
            label="Pan canvas"
            className={pan ? 'chosen' : ''}
            aria-pressed={pan}
            onClick={() => tool(true)}
          >
            <Hand />
          </IconBtn>
          <span className="rule" />
          <HistoryControls />
          <span className="rule" />
          <IconBtn
            label="Auto-arrange"
            disabled={!w.nodes.length}
            onClick={() => {
              send({ type: 'arrange' })
              setAutoFit((v) => v + 1)
            }}
          >
            <Network />
          </IconBtn>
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
      <div className="canvas-bottom">
        <div className="floating zoom-tools">
          <IconBtn
            label="Zoom out"
            disabled={zoom <= 0.05}
            onClick={() => changeZoom(Math.max(0.05, zoom / 1.2))}
          >
            <Minus />
          </IconBtn>
          <button className="percent" title="Zoom to 100%" onClick={() => changeZoom(1)}>
            {Math.round(zoom * 100)}%
          </button>
          <IconBtn
            label="Zoom in"
            disabled={zoom >= 2}
            onClick={() => changeZoom(Math.min(2, zoom * 1.2))}
          >
            <Plus />
          </IconBtn>
          <span className="rule" />
          <IconBtn
            label="Fit all concepts"
            className="fit-all"
            onClick={() => {
              focus(true, 240)
              send({ type: 'fit', detail: 'all' })
            }}
          >
            <Maximize />
          </IconBtn>
        </div>
        <span className="canvas-count">
          <span>
            {w.nodes.length} concept{w.nodes.length === 1 ? '' : 's'}
          </span>
          <i /> {Math.max(w.nodes.length - 1, 0)} branch{w.nodes.length === 2 ? '' : 'es'}
        </span>
      </div>
      {!w.nodes.length && <EmptySpace />}
    </div>
  )
}
export default function Graph(props: { onOpen?: () => void; focusSignal: number }) {
  return (
    <ReactFlowProvider>
      <GraphBody {...props} />
    </ReactFlowProvider>
  )
}
