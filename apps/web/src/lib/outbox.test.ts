import { beforeEach, expect, test } from 'bun:test'

import type { NewTransaction } from '#/features/transactions/types'

import {
  discard,
  enqueue,
  flush,
  isNetworkError,
  pending,
  resetOutboxCache,
} from './outbox'

const memory = new Map<string, string>()
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => void memory.set(key, value),
  },
})

const entry = (id: string): NewTransaction & { id: string } => ({
  id,
  kind: 'expense',
  amount: '10.00',
  date: '2026-12-05',
  description: '',
  accountId: 'a',
  categoryId: '',
  fromAccountId: '',
  toAccountId: '',
})

beforeEach(() => {
  memory.clear()
  resetOutboxCache()
})

test('an entry survives a reload and is queued once', () => {
  enqueue(entry('one'))
  enqueue(entry('one'))
  resetOutboxCache()
  expect(pending().map((p) => p.id)).toEqual(['one'])
})

const DONE = { status: 'done' } as const

test('flush sends oldest first and empties the queue', async () => {
  enqueue(entry('one'))
  enqueue(entry('two'))
  const sent: string[] = []
  const result = await flush((draft) => {
    sent.push(draft.id ?? '')
    return Promise.resolve(DONE)
  })
  expect(sent).toEqual(['one', 'two'])
  expect(result).toEqual({ sent: 2, blocked: false })
  expect(pending()).toHaveLength(0)
})

test('an unreachable laptop stops the flush and keeps everything', async () => {
  enqueue(entry('one'))
  enqueue(entry('two'))
  let calls = 0
  const result = await flush(() => {
    calls += 1
    return Promise.reject(new TypeError('Failed to fetch'))
  })
  expect(calls).toBe(1)
  expect(result.blocked).toBe(true)
  expect(pending().map((p) => p.error)).toEqual([undefined, undefined])
})

test('a laptop whose service is down is retried, not marked as refusing', async () => {
  enqueue(entry('one'))
  const result = await flush(() => Promise.resolve({ status: 'retry' }))
  expect(result).toEqual({ sent: 0, blocked: true })
  expect(pending()[0]?.error).toBeUndefined()
})

test('a refused entry is marked and the rest still go', async () => {
  enqueue(entry('bad'))
  enqueue(entry('good'))
  const result = await flush((draft) =>
    Promise.resolve(
      draft.id === 'bad'
        ? { status: 'refused', message: 'Account is archived' }
        : DONE,
    ),
  )
  expect(result).toEqual({ sent: 1, blocked: false })
  expect(pending().map((p) => [p.id, p.error])).toEqual([
    ['bad', 'Account is archived'],
  ])
  discard('bad')
  expect(pending()).toHaveLength(0)
})

test('a field the server rejects before trying is marked too', async () => {
  enqueue(entry('odd'))
  await flush(() => Promise.reject(new Error('Amount must be positive')))
  expect(pending()[0]?.error).toBe('Amount must be positive')
})

test('only requests with no answer count as network errors', () => {
  expect(isNetworkError(new TypeError('Failed to fetch'))).toBe(true)
  expect(isNetworkError(new DOMException('slow', 'TimeoutError'))).toBe(true)
  expect(isNetworkError(new Error('Amount must be positive'))).toBe(false)
})
