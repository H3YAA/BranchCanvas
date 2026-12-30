import { initial, reduce, type Action, type Store } from './domain/model.ts'
const key = 'branchcanvas.studio.v1'
export const backend = !!document.querySelector('meta[name="branchcanvas-api"]')
const request = async (url: string, options: RequestInit = {}) => {
  const res = await fetch(url, { ...options, signal: AbortSignal.timeout(12000) })
  if (!res.ok)
    throw Error(
      res.status === 409
        ? 'Another tab saved changes. Export a copy, then reload.'
        : 'Save failed. Check the local server and reload.'
    )
  return res.json()
}
export function load(): Promise<Store> {
  return backend
    ? request('/api/state')
    : Promise.resolve().then(() => {
        const data = localStorage.getItem(key)
        if (!data) return initial()
        const parsed = JSON.parse(data) as Store
        if (parsed.state.version !== 1 || !parsed.state.projects.length)
          throw Error('Unsupported saved version.')
        return parsed
      })
}
export type Status = 'saved' | 'saving' | 'temporary'
export function createStudio(start: Store, temporary = false) {
  let value = start
  let error = ''
  let pending = 0
  let queue = Promise.resolve()
  let status: Status = temporary ? 'temporary' : 'saved'
  const subscribers = new Set<() => void>()
  let snapshot: { value: Store; status: Status; error: string } = { value, status, error }
  function update() {
    snapshot = { value, status, error }
    subscribers.forEach((f) => f())
  }
  function dispatch(action: Action) {
    const at = new Date().toISOString()
    const revision = value.revision
    value = reduce(value, action, at)
    if (!temporary && !error) {
      if (!backend) {
        try {
          const prev = localStorage.getItem(key)
          if (prev && JSON.parse(prev).revision !== revision) throw Error('conflict')
          localStorage.setItem(key, JSON.stringify(value))
        } catch (e) {
          error =
            e instanceof Error && e.message === 'conflict'
              ? 'Another tab saved changes. Export, then reload.'
              : 'Browser storage is full or unavailable. Export a backup.'
        }
      } else {
        pending++
        status = 'saving'
        queue = queue
          .then(async () => {
            if (error) return
            const saved = await request('/api/actions', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'X-BranchCanvas': '1' },
              body: JSON.stringify({ revision, action, at }),
            })
            if (saved.revision !== revision + 1) throw Error('Version mismatch. Export, then reload.')
          })
          .catch((e) => {
            error = e.message || 'Error saving changes.'
          })
          .finally(() => {
            if (--pending === 0) status = 'saved'
            update()
          })
      }
    }
    update()
  }
  window.addEventListener('beforeunload', (e) => {
    if (pending || error) {
      e.preventDefault()
      e.returnValue = true
    }
  })
  return {
    dispatch,
    get: () => snapshot,
    subscribe: (fn: () => void) => {
      subscribers.add(fn)
      return () => {
        subscribers.delete(fn)
      }
    },
  }
}
export type Studio = ReturnType<typeof createStudio>
export function download(name: string, content: string, mime: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([content], { type: mime }))
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 3000)
}
