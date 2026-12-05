// Entries made while the laptop couldn't be reached. They wait here, on the
// phone, and go out when it can: each carries its own id, so sending one twice
// records it once. Browser only.

import type { NewTransaction, SendResult } from '#/features/transactions/types'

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
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.ready
        .then((registration) => {
          registration.active?.postMessage({ type: 'QUEUE_CHANGED' })
        })
        .catch(() => undefined)
    }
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

export type FlushResult = {
  sent: number
  /** True when the laptop couldn't take the rest right now, so try again later. */
  blocked: boolean
}

/**
 * Sends the queue, oldest first. It stops at the first sign the laptop can't
 * take entries right now (the rest would fail too); an entry the laptop
 * refuses is marked and skipped.
 */
export async function flush(
  send: (draft: NewTransaction) => Promise<SendResult>,
): Promise<FlushResult> {
  let sent = 0
  for (const item of pending()) {
    if (item.error) continue
    let result: SendResult
    try {
      result = await send(item.draft)
    } catch (error) {
      if (isNetworkError(error)) return { sent, blocked: true }
      // Thrown by the server before it tried (a field it doesn't accept).
      result = {
        status: 'refused',
        message:
          error instanceof Error ? error.message : 'Something went wrong',
      }
    }
    if (result.status === 'retry') return { sent, blocked: true }
    if (result.status === 'done') {
      discard(item.id)
      sent += 1
    } else {
      mark(item.id, result.message)
    }
  }
  return { sent, blocked: false }
}

function mark(id: string, error: string) {
  store(pending().map((item) => (item.id === id ? { ...item, error } : item)))
}

/** For tests: forget the in-memory copy so the next read loads from storage. */
export function resetOutboxCache() {
  cache = null
}
