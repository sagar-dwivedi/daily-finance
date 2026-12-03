// oxlint-disable typescript/no-unsafe-type-assertion -- JSON response bodies; the expectations assert their shape
import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import type { Deps } from '@daily-finance/application'
import {
  createSequentialIds,
  createTestClock,
} from '@daily-finance/application/testing'
import {
  createSqliteRepositories,
  openDatabase,
  runMigrations,
  type DatabaseHandle,
} from '@daily-finance/infrastructure'

import { createApp } from './app'
import { env } from './env'

// HTTP-level tests against a temporary on-disk SQLite database.
const dir = mkdtempSync(join(tmpdir(), 'daily-finance-api-'))
let handle: DatabaseHandle
let deps: Deps
let app: ReturnType<typeof createApp>

beforeAll(() => {
  handle = openDatabase(join(dir, 'api.sqlite'))
  runMigrations(handle.db)
  deps = {
    ...createSqliteRepositories(handle.db),
    clock: createTestClock('2026-01-10T10:00:00Z'),
    ids: createSequentialIds(),
  }
  app = createApp(deps)
})

afterAll(() => {
  handle.close()
  rmSync(dir, { recursive: true, force: true })
})

type Reply = { status: number; body: unknown }

async function call(
  method: string,
  path: string,
  body?: unknown,
): Promise<Reply> {
  const response = await app.handle(
    new Request(`http://api.test${path}`, {
      method,
      headers: body === undefined ? {} : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  )
  return { status: response.status, body: await response.json() }
}

const idOf = (reply: Reply) => (reply.body as { id: string }).id
const firstId = async (path: string) =>
  ((await call('GET', path)).body as { id: string }[])[0]?.id ?? ''

describe('accounts', () => {
  test('create returns 201 and the account is listed', async () => {
    const created = await call('POST', '/accounts', {
      name: '  Cash ',
      openingBalance: 500,
    })
    expect(created.status).toBe(201)
    expect(created.body).toEqual({
      id: 'id-1',
      name: 'Cash',
      openingBalance: 500,
      archived: false,
    })
    expect(await call('GET', '/accounts')).toEqual({
      status: 200,
      body: [created.body],
    })
  })

  test('amounts outside the safe-integer range are 400 VALIDATION', async () => {
    const res = await call('POST', '/accounts', {
      name: 'Bank',
      openingBalance: 1.5,
    })
    expect(res.status).toBe(400)
    expect(res.body).toMatchObject({ error: { code: 'VALIDATION' } })
  })

  test('domain rule violations are 422 with the domain code', async () => {
    const res = await call('POST', '/accounts', {
      name: '   ',
      openingBalance: 0,
    })
    expect(res.status).toBe(422)
    expect(res.body).toMatchObject({ error: { code: 'INVALID_ACCOUNT' } })
  })
})

describe('categories', () => {
  test('a duplicate name of the same type is 409 CONFLICT', async () => {
    expect(
      (await call('POST', '/categories', { name: 'Food', type: 'expense' }))
        .status,
    ).toBe(201)
    const dup = await call('POST', '/categories', {
      name: 'food',
      type: 'expense',
    })
    expect(dup.status).toBe(409)
    expect(dup.body).toMatchObject({ error: { code: 'CONFLICT' } })
  })

  test('list filters by type', async () => {
    await call('POST', '/categories', { name: 'Salary', type: 'income' })
    const expenses = await call('GET', '/categories?type=expense')
    expect(expenses.body).toMatchObject([{ name: 'Food', type: 'expense' }])
  })
})

describe('transactions', () => {
  let cashId = ''
  let bankId = ''
  let foodId = ''
  let salaryId = ''

  beforeAll(async () => {
    cashId = idOf(
      await call('POST', '/accounts', { name: 'Wallet', openingBalance: 0 }),
    )
    bankId = idOf(
      await call('POST', '/accounts', { name: 'Bank', openingBalance: 0 }),
    )
    foodId = await firstId('/categories?type=expense')
    salaryId = await firstId('/categories?type=income')
  })

  test('record, edit with null to clear, then soft-delete', async () => {
    const recorded = await call('POST', '/transactions', {
      type: 'expense',
      amount: 500,
      accountId: cashId,
      categoryId: foodId,
      description: '  lunch ',
      occurredAt: '2026-01-09T00:00:00Z',
    })
    expect(recorded.status).toBe(201)
    expect(recorded.body).toMatchObject({
      type: 'expense',
      amount: 500,
      description: 'lunch',
      occurredAt: '2026-01-09T00:00:00Z',
      accountId: cashId,
      categoryId: foodId,
      fromAccountId: null,
      deletedAt: null,
    })
    const id = idOf(recorded)

    const edited = await call('PATCH', `/transactions/${id}`, {
      amount: 300,
      categoryId: null,
      description: null,
    })
    expect(edited.status).toBe(200)
    expect(edited.body).toMatchObject({
      amount: 300,
      categoryId: null,
      description: null,
    })

    const removed = await call('DELETE', `/transactions/${id}`)
    expect(removed.body).toMatchObject({ deletedAt: '2026-01-10T10:00:00Z' })

    const active = (await call('GET', '/transactions')).body as { id: string }[]
    expect(active.map((tx) => tx.id)).not.toContain(id)
    const all = (await call('GET', '/transactions?includeDeleted=true'))
      .body as {
      id: string
    }[]
    expect(all.map((tx) => tx.id)).toContain(id)
  })

  test('a transfer has accounts set and no account or category', async () => {
    const res = await call('POST', '/transactions', {
      type: 'transfer',
      amount: 200,
      fromAccountId: cashId,
      toAccountId: bankId,
      occurredAt: '2026-02-01T00:00:00Z',
    })
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({
      type: 'transfer',
      accountId: null,
      categoryId: null,
      fromAccountId: cashId,
      toAccountId: bankId,
    })
  })

  test('list filters by time window, with an exclusive upper bound', async () => {
    const inside = idOf(
      await call('POST', '/transactions', {
        type: 'income',
        amount: 10,
        accountId: bankId,
        categoryId: salaryId,
        occurredAt: '2026-03-15T00:00:00Z',
      }),
    )
    const list = (
      await call(
        'GET',
        '/transactions?from=2026-03-01T00:00:00Z&to=2026-04-01T00:00:00Z',
      )
    ).body as { id: string }[]
    expect(list.map((tx) => tx.id)).toEqual([inside])
  })

  test('domain and application failures map to 422, 409 and 404', async () => {
    const same = await call('POST', '/transactions', {
      type: 'transfer',
      amount: 1,
      fromAccountId: bankId,
      toAccountId: bankId,
      occurredAt: '2026-01-01T00:00:00Z',
    })
    expect(same.status).toBe(422)
    expect(same.body).toMatchObject({ error: { code: 'INVALID_TRANSACTION' } })

    const missing = await call('POST', '/transactions', {
      type: 'expense',
      amount: 1,
      accountId: 'no-such-account',
      occurredAt: '2026-01-01T00:00:00Z',
    })
    expect(missing.status).toBe(404)
    expect(missing.body).toMatchObject({ error: { code: 'NOT_FOUND' } })

    const wrongType = await call('POST', '/transactions', {
      type: 'expense',
      amount: 1,
      accountId: cashId,
      categoryId: salaryId,
      occurredAt: '2026-01-01T00:00:00Z',
    })
    expect(wrongType.status).toBe(422)
    expect(wrongType.body).toMatchObject({ error: { code: 'RULE_VIOLATION' } })
  })

  test('impossible dates are 400 BAD_REQUEST, not 500', async () => {
    const res = await call('POST', '/transactions', {
      type: 'income',
      amount: 1,
      accountId: cashId,
      occurredAt: '2026-02-30T00:00:00Z',
    })
    expect(res.status).toBe(400)
    expect(res.body).toMatchObject({ error: { code: 'BAD_REQUEST' } })
  })

  test('editing a deleted transaction is 422', async () => {
    const id = idOf(
      await call('POST', '/transactions', {
        type: 'income',
        amount: 5,
        accountId: cashId,
        occurredAt: '2026-01-01T00:00:00Z',
      }),
    )
    await call('DELETE', `/transactions/${id}`)
    const res = await call('PATCH', `/transactions/${id}`, { amount: 6 })
    expect(res.status).toBe(422)
    expect(res.body).toMatchObject({ error: { code: 'INVALID_TRANSACTION' } })
  })
})

test('unknown routes return a JSON 404', async () => {
  const res = await call('GET', '/nope')
  expect(res.status).toBe(404)
  expect(res.body).toEqual({
    error: { code: 'NOT_FOUND', message: 'Route not found' },
  })
})

test('unexpected failures are a generic 500 that leaks nothing', async () => {
  const silence = spyOn(console, 'error').mockImplementation(() => {})
  try {
    const broken = createApp({
      ...deps,
      accounts: {
        ...deps.accounts,
        list: async () => {
          throw new Error('SQLITE_CORRUPT: /private/path')
        },
      },
    })
    const res = await broken.handle(new Request('http://api.test/accounts'))
    const text = await res.text()
    expect(res.status).toBe(500)
    expect(text).toContain('Internal server error')
    expect(text).not.toContain('SQLITE')
  } finally {
    silence.mockRestore()
  }
})

test('paise beyond the safe-integer range is rejected at the boundary', async () => {
  const tooLarge = await call('POST', '/accounts', {
    name: 'Huge',
    openingBalance: Number.MAX_SAFE_INTEGER + 1,
  })
  expect(tooLarge.status).toBe(400)
  expect(tooLarge.body).toMatchObject({ error: { code: 'VALIDATION' } })
})

describe('OpenAPI docs', () => {
  test('are not served unless enabled', async () => {
    const res = await app.handle(new Request('http://api.test/openapi/json'))
    expect(res.status).toBe(404)
  })

  test('describe every route, its success status and its error responses', async () => {
    const docsApp = createApp(deps, { docs: true })
    const res = await docsApp.handle(
      new Request('http://api.test/openapi/json'),
    )
    expect(res.status).toBe(200)
    const doc = (await res.json()) as {
      paths: Record<
        string,
        Record<string, { responses: Record<string, unknown> }>
      >
    }

    expect(Object.keys(doc.paths).toSorted()).toEqual([
      '/accounts',
      '/accounts/{id}/archive',
      '/accounts/{id}/balance',
      '/accounts/{id}/unarchive',
      '/categories',
      '/categories/{id}/archive',
      '/categories/{id}/unarchive',
      '/transactions',
      '/transactions/{id}',
    ])
    expect(
      Object.keys(doc.paths['/accounts']!.post!.responses).toSorted(),
    ).toEqual(['201', '400', '404', '409', '422', '500'])
    expect(Object.keys(doc.paths['/transactions/{id}']!).toSorted()).toEqual([
      'delete',
      'get',
      'patch',
    ])

    // The merged guard must give every operation the shared error responses.
    for (const operations of Object.values(doc.paths)) {
      for (const operation of Object.values(operations)) {
        const statuses = Object.keys(operation.responses)
        for (const status of ['400', '404', '409', '422', '500']) {
          expect(statuses).toContain(status)
        }
      }
    }
  })
})

describe('server options', () => {
  test('listens on loopback and rejects oversized bodies', async () => {
    const server = createApp(deps).listen({ ...env.serve, port: 0 })
    try {
      expect(server.server?.hostname).toBe('127.0.0.1')
      const url = `http://127.0.0.1:${server.server?.port}/accounts`
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: 'x'.repeat(200_000), openingBalance: 0 }),
      })
      expect(res.status).toBe(413)
    } finally {
      await server.stop()
    }
  })
})

describe('balances and archiving', () => {
  test('balance follows transactions; archiving blocks new ones; unarchive restores', async () => {
    const acct = idOf(
      await call('POST', '/accounts', {
        name: 'Lifecycle',
        openingBalance: 100,
      }),
    )
    const expense = await call('POST', '/transactions', {
      type: 'expense',
      amount: 30,
      accountId: acct,
      occurredAt: '2026-01-05T00:00:00Z',
    })
    expect(expense.status).toBe(201)

    expect(await call('GET', `/accounts/${acct}/balance`)).toEqual({
      status: 200,
      body: { accountId: acct, balance: 70 },
    })

    const archived = await call('POST', `/accounts/${acct}/archive`)
    expect(archived.body).toMatchObject({ id: acct, archived: true })
    const blocked = await call('POST', '/transactions', {
      type: 'income',
      amount: 5,
      accountId: acct,
      occurredAt: '2026-01-06T00:00:00Z',
    })
    expect(blocked.status).toBe(422)
    expect(blocked.body).toMatchObject({ error: { code: 'RULE_VIOLATION' } })

    const restored = await call('POST', `/accounts/${acct}/unarchive`)
    expect(restored.body).toMatchObject({ id: acct, archived: false })
  })

  test('unknown accounts and categories are 404', async () => {
    expect((await call('GET', '/accounts/nope/balance')).status).toBe(404)
    expect((await call('POST', '/accounts/nope/archive')).status).toBe(404)
    expect((await call('POST', '/categories/nope/archive')).status).toBe(404)
  })
})

describe('fetch one transaction', () => {
  test('returns the transaction, including a deleted one; unknown ids are 404', async () => {
    const acct = idOf(
      await call('POST', '/accounts', { name: 'Single', openingBalance: 0 }),
    )
    const id = idOf(
      await call('POST', '/transactions', {
        type: 'income',
        amount: 42,
        accountId: acct,
        occurredAt: '2026-01-07T00:00:00Z',
      }),
    )
    expect(await call('GET', `/transactions/${id}`)).toMatchObject({
      status: 200,
      body: { id, amount: 42, deletedAt: null },
    })
    await call('DELETE', `/transactions/${id}`)
    expect(await call('GET', `/transactions/${id}`)).toMatchObject({
      status: 200,
      body: { id, deletedAt: '2026-01-10T10:00:00Z' },
    })
    expect((await call('GET', '/transactions/nope')).status).toBe(404)
  })
})
