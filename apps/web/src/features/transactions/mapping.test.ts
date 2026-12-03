import { expect, test } from 'bun:test'

import { dayAfter, dayStart } from '#/lib/dates'

import { toCreateBody, toEditBody } from './mapping'
import type { NewTransaction } from './types'

const base: NewTransaction = {
  kind: 'expense',
  amount: '250.50',
  date: '2026-01-05',
  description: '  Groceries ',
  accountId: 'cash',
  categoryId: '',
  fromAccountId: '',
  toAccountId: '',
}

test('a day is India time midnight, and the upper bound is the next midnight', () => {
  expect(dayStart('2026-01-05')).toBe('2026-01-04T18:30:00Z')
  expect(dayAfter('2026-01-05')).toBe('2026-01-05T18:30:00Z')
})

test('an expense posts paise, the trimmed description and no empty category', () => {
  expect(toCreateBody(base)).toEqual({
    type: 'expense',
    amount: 25050,
    occurredAt: '2026-01-04T18:30:00Z',
    description: 'Groceries',
    accountId: 'cash',
    categoryId: undefined,
  })
})

test('a transfer carries both accounts and no category', () => {
  const body = toCreateBody({
    ...base,
    kind: 'transfer',
    categoryId: 'food',
    fromAccountId: 'cash',
    toAccountId: 'bank',
  })
  expect(body).toMatchObject({
    type: 'transfer',
    fromAccountId: 'cash',
    toAccountId: 'bank',
  })
  expect(body).not.toHaveProperty('categoryId')
  expect(body).not.toHaveProperty('accountId')
})

test('an edit clears blank description and category, and omits category for transfers', () => {
  const edit = {
    id: 't1',
    kind: 'income' as const,
    amount: '10',
    date: '2026-01-05',
    description: '   ',
    categoryId: '',
  }
  expect(toEditBody(edit)).toMatchObject({
    description: null,
    categoryId: null,
  })
  expect(toEditBody({ ...edit, kind: 'transfer' })).not.toHaveProperty(
    'categoryId',
  )
})
