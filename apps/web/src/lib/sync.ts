// Moves the phone's queue (lib/outbox.ts) to the laptop. Browser only.

import { createTransaction } from '#/features/transactions/server'
import type { NewTransaction } from '#/features/transactions/types'

import { enqueue, flush, isNetworkError, pending, subscribe } from './outbox'

/** How long to wait for the laptop to answer one entry. */
const PATIENCE_MS = 8000

const send = (draft: NewTransaction) =>
  createTransaction({ data: draft, signal: AbortSignal.timeout(PATIENCE_MS) })

/**
 * Sends one new entry now. If the laptop can't take it right now, it is kept
 * on this phone instead and goes out later. Throws if the laptop refuses it.
 */
export async function submit(
  draft: NewTransaction & { id: string },
): Promise<'sent' | 'queued'> {
  try {
    const result = await send(draft)
    if (result.status === 'done') return 'sent'
    if (result.status === 'refused') throw new Error(result.message)
  } catch (error) {
    if (!isNetworkError(error)) throw error
  }
  enqueue(draft)
  return 'queued'
}

/** Seconds between tries while the laptop stays out of reach: quick at first, then calm. */
const BACKOFF_MS = [5_000, 15_000, 45_000, 120_000] as const

export function backoff(failures: number): number {
  return BACKOFF_MS[Math.min(failures, BACKOFF_MS.length - 1)] ?? 120_000
}

const LOCK = 'daily-finance-sync'

/**
 * One tab sends at a time: with the app open in two tabs, both would otherwise
 * post the same entries. Without Web Locks (an insecure page) it just runs.
 */
async function alone<T>(work: () => Promise<T>): Promise<T | undefined> {
  if (typeof navigator.locks === 'undefined') return work()
  return navigator.locks.request(LOCK, { ifAvailable: true }, (lock) =>
    lock ? work() : undefined,
  )
}

let failures = 0
let timer: ReturnType<typeof setTimeout> | undefined
let onSynced: (sent: number) => void = () => undefined

const hasWaiting = () => pending().some((item) => !item.error)

/** Tries the queue once; if the laptop is still out of reach, tries again later. */
export async function syncNow(): Promise<void> {
  clearTimeout(timer)
  timer = undefined
  if (!hasWaiting()) return
  const result = await alone(() => flush(send))
  if (!result) return // another tab is on it
  if (result.sent > 0) {
    failures = 0
    onSynced(result.sent)
  }
  if (result.blocked) schedule(failures++)
}

function schedule(attempt: number) {
  if (timer !== undefined || !hasWaiting()) return
  timer = setTimeout(() => void syncNow(), backoff(attempt))
}

/**
 * Starts syncing: now, whenever the phone comes back online or into view, when
 * something new is queued, and on a backing-off timer while the laptop is away.
 * `synced` runs after entries went through. Returns the cleanup.
 */
export function startSync(synced: (sent: number) => void): () => void {
  onSynced = synced
  const retry = () => {
    failures = 0
    void syncNow()
  }
  const onVisible = () => {
    if (document.visibilityState === 'visible') retry()
  }
  const onWorkerMessage = (event: MessageEvent) => {
    if (event.data?.type === 'SYNC_OUTBOX') retry()
  }
  const unsubscribe = subscribe(() => schedule(failures))
  window.addEventListener('online', retry)
  document.addEventListener('visibilitychange', onVisible)
  navigator.serviceWorker?.addEventListener('message', onWorkerMessage)
  void syncNow()
  return () => {
    clearTimeout(timer)
    timer = undefined
    unsubscribe()
    window.removeEventListener('online', retry)
    document.removeEventListener('visibilitychange', onVisible)
    navigator.serviceWorker?.removeEventListener('message', onWorkerMessage)
    onSynced = () => undefined
  }
}
