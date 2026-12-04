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

test('flush sends oldest first and empties the queue', async () => {
  enqueue(entry('one'))
  enqueue(entry('two'))
  const sent: string[] = []
  const count = await flush((draft) => {
    sent.push(draft.id ?? '')
    return Promise.resolve()
  })
  expect(sent).toEqual(['one', 'two'])
  expect(count).toBe(2)
  expect(pending()).toHaveLength(0)
})

test('an unreachable laptop stops the flush and keeps everything', async () => {
  enqueue(entry('one'))
  enqueue(entry('two'))
  let calls = 0
  await flush(() => {
    calls += 1
    return Promise.reject(new TypeError('Failed to fetch'))
  })
  expect(calls).toBe(1)
  expect(pending()).toHaveLength(2)
})

test('a refused entry is marked and the rest still go', async () => {
  enqueue(entry('bad'))
  enqueue(entry('good'))
  await flush((draft) =>
    draft.id === 'bad'
      ? Promise.reject(new Error('Account is archived'))
      : Promise.resolve(),
  )
  expect(pending().map((p) => [p.id, p.error])).toEqual([
    ['bad', 'Account is archived'],
  ])
  discard('bad')
  expect(pending()).toHaveLength(0)
})

test('only requests with no answer count as network errors', () => {
  expect(isNetworkError(new TypeError('Failed to fetch'))).toBe(true)
  expect(isNetworkError(new DOMException('slow', 'TimeoutError'))).toBe(true)
  expect(isNetworkError(new Error('Amount must be positive'))).toBe(false)
})
