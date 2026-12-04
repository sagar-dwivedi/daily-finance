// Entries made while the laptop couldn't be reached. They wait here, on the
// phone, and go out when it can: each carries its own id, so sending one twice
// records it once. Browser only.

import type { NewTransaction } from '#/features/transactions/types'

export type Pending = {
  /** Same as `draft.id`; the key for sending and for discarding. */
  id: string
  draft: NewTransaction
  /** Why the laptop refused it, if it did. An entry like that won't succeed on retry. */
  error?: string
}

const KEY = 'daily-finance:outbox'

let cache: readonly Pending[] | null = null
const listeners = new Set<() => void>()

function isPending(value: unknown): value is Pending {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'draft' in value &&
    typeof value.draft === 'object'
  )
}

function load(): readonly Pending[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter(isPending) : []
  } catch {
    return []
  }
}

function store(next: readonly Pending[]) {
  cache = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Storage full or blocked: the entry stays in memory until the page closes.
  }
  for (const listener of listeners) listener()
}

/** The queue, as a stable value for `useSyncExternalStore`. */
export function pending(): readonly Pending[] {
  cache ??= load()
  return cache
}

const EMPTY: readonly Pending[] = []
export const serverPending = () => EMPTY

export function subscribe(listener: () => void) {
  listeners.add(listener)
  // Another tab changed the queue.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return
    cache = null
    listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function enqueue(draft: NewTransaction & { id: string }) {
  if (pending().some((item) => item.id === draft.id)) return
  store([...pending(), { id: draft.id, draft }])
}

export function discard(id: string) {
  store(pending().filter((item) => item.id !== id))
}

/** True when the request never got an answer: offline, unreachable or too slow. */
export function isNetworkError(error: unknown): boolean {
  return (
    error instanceof TypeError ||
    (error instanceof DOMException &&
      (error.name === 'AbortError' || error.name === 'TimeoutError'))
  )
}

let running: Promise<number> | null = null

/**
 * Sends the queue, oldest first, and returns how many went through. It stops
 * at the first unreachable-laptop failure (the rest would fail too); an entry
 * the laptop refuses is marked and skipped.
 */
export function flush(send: (draft: NewTransaction) => Promise<unknown>) {
  running ??= (async () => {
    let sent = 0
    for (const item of pending()) {
      if (item.error) continue
      try {
        await send(item.draft)
        discard(item.id)
        sent += 1
      } catch (error) {
        if (isNetworkError(error)) break
        const message =
          error instanceof Error ? error.message : 'Something went wrong'
        store(
          pending().map((p) =>
            p.id === item.id ? { ...p, error: message } : p,
          ),
        )
      }
    }
    return sent
  })().finally(() => {
    running = null
  })
  return running
}

/** For tests: forget the in-memory copy so the next read loads from storage. */
export function resetOutboxCache() {
  cache = null
}
