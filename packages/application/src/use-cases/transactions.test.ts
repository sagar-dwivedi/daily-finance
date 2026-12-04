import { describe, expect, test } from 'bun:test'

import {
  Account,
  AccountId,
  Category,
  CategoryId,
  Money,
  TransactionId,
  type Transaction,
} from '@daily-finance/domain'

import { createTestDeps, errorCodeOf } from '../testing'
import {
  deleteTransaction,
  editTransaction,
  listTransactions,
  recordTransaction,
} from './transactions'

const at = (iso: string) => Temporal.Instant.from(iso)
const when = at('2026-01-09T00:00:00Z')

const categoryOf = (tx: Transaction): string | undefined =>
  tx.type === 'transfer' ? undefined : tx.categoryId

async function setup() {
  const deps = createTestDeps()
  const account = (id: string, archived = false) => {
    const a = Account.create({
      id: AccountId.of(id),
      name: id,
      openingBalance: Money.create(0),
    })
    return deps.accounts.save(archived ? Account.archive(a) : a)
  }
  const category = (
    id: string,
    type: 'income' | 'expense',
    archived = false,
  ) => {
    const c = Category.create({ id: CategoryId.of(id), name: id, type })
    return deps.categories.save(archived ? Category.archive(c) : c)
  }

  await account('cash')
  await account('bank')
  await account('closed', true)
  await category('food', 'expense')
  await category('salary', 'income')
  await category('old-food', 'expense', true)
  return { deps, account, category }
}

const spend = {
  type: 'expense',
  amount: 500,
  accountId: 'cash',
  occurredAt: when,
} as const

describe('recordTransaction', () => {
  test('saves with the generated id and the clock time', async () => {
    const { deps } = await setup()
    const tx = await recordTransaction(deps, {
      ...spend,
      categoryId: 'food',
      description: ' lunch ',
    })
    expect(tx.id).toBe(TransactionId.of('id-1'))
    expect(tx.createdAt.equals(deps.clock.now())).toBe(true)
    expect(tx.description).toBe('lunch')
    expect(categoryOf(tx)).toBe('food')
    expect(await deps.transactions.findById(tx.id)).toEqual(tx)
  })

  test('works without a category', async () => {
    const { deps } = await setup()
    const tx = await recordTransaction(deps, spend)
    expect(categoryOf(tx)).toBeUndefined()
  })

  test('income and transfer are saved too', async () => {
    const { deps } = await setup()
    await recordTransaction(deps, {
      type: 'income',
      amount: 9000,
      accountId: 'bank',
      categoryId: 'salary',
      occurredAt: when,
    })
    await recordTransaction(deps, {
      type: 'transfer',
      amount: 2000,
      fromAccountId: 'cash',
      toAccountId: 'bank',
      occurredAt: when,
    })
    expect(await deps.transactions.list()).toHaveLength(2)
  })

  test('rejects a missing or archived account', async () => {
    const { deps } = await setup()
    expect(
      await errorCodeOf(
        recordTransaction(deps, { ...spend, accountId: 'nope' }),
      ),
    ).toBe('NOT_FOUND')
    expect(
      await errorCodeOf(
        recordTransaction(deps, { ...spend, accountId: 'closed' }),
      ),
    ).toBe('RULE_VIOLATION')
  })

  test('rejects a missing, archived or wrong-type category', async () => {
    const { deps } = await setup()
    const withCategory = (categoryId: string) =>
      errorCodeOf(recordTransaction(deps, { ...spend, categoryId }))
    expect(await withCategory('nope')).toBe('NOT_FOUND')
    expect(await withCategory('old-food')).toBe('RULE_VIOLATION')
    expect(await withCategory('salary')).toBe('RULE_VIOLATION')
  })

  test('transfers check both accounts', async () => {
    const { deps } = await setup()
    const move = (fromAccountId: string, toAccountId: string) =>
      errorCodeOf(
        recordTransaction(deps, {
          type: 'transfer',
          amount: 100,
          fromAccountId,
          toAccountId,
          occurredAt: when,
        }),
      )
    expect(await move('nope', 'bank')).toBe('NOT_FOUND')
    expect(await move('cash', 'nope')).toBe('NOT_FOUND')
    expect(await move('closed', 'bank')).toBe('RULE_VIOLATION')
    expect(await move('cash', 'closed')).toBe('RULE_VIOLATION')
    expect(await move('cash', 'cash')).toBe('INVALID_TRANSACTION')
  })

  test('rejects invalid amounts, and failures save nothing', async () => {
    const { deps } = await setup()
    for (const amount of [0, -5]) {
      expect(
        await errorCodeOf(recordTransaction(deps, { ...spend, amount })),
      ).toBe('INVALID_TRANSACTION')
    }
    expect(
      await errorCodeOf(recordTransaction(deps, { ...spend, amount: 1.5 })),
    ).toBe('INVALID_MONEY')
    expect(
      await errorCodeOf(
        recordTransaction(deps, { ...spend, accountId: 'nope' }),
      ),
    ).toBe('NOT_FOUND')
    expect(await deps.transactions.list({ includeDeleted: true })).toHaveLength(
      0,
    )
  })
})

describe('editTransaction', () => {
  test('updates fields with the clock time', async () => {
    const { deps } = await setup()
    const tx = await recordTransaction(deps, spend)
    deps.clock.set(at('2026-01-11T00:00:00Z'))

    const edited = await editTransaction(deps, {
      id: tx.id,
      amount: 700,
      description: 'dinner',
    })
    expect(edited.amount.amount).toBe(700)
    expect(edited.description).toBe('dinner')
    expect(edited.updatedAt.equals(at('2026-01-11T00:00:00Z'))).toBe(true)
    expect(await deps.transactions.findById(tx.id)).toEqual(edited)
  })

  test('rejects missing and deleted transactions', async () => {
    const { deps } = await setup()
    expect(
      await errorCodeOf(editTransaction(deps, { id: 'nope', amount: 1 })),
    ).toBe('NOT_FOUND')
    const tx = await recordTransaction(deps, spend)
    await deleteTransaction(deps, { id: tx.id })
    expect(
      await errorCodeOf(editTransaction(deps, { id: tx.id, amount: 1 })),
    ).toBe('INVALID_TRANSACTION')
  })

  test('validates a newly assigned category', async () => {
    const { deps } = await setup()
    const tx = await recordTransaction(deps, spend)
    const assign = (categoryId: string) =>
      errorCodeOf(editTransaction(deps, { id: tx.id, categoryId }))
    expect(await assign('nope')).toBe('NOT_FOUND')
    expect(await assign('old-food')).toBe('RULE_VIOLATION')
    expect(await assign('salary')).toBe('RULE_VIOLATION')

    const ok = await editTransaction(deps, { id: tx.id, categoryId: 'food' })
    expect(categoryOf(ok)).toBe('food')
  })

  test('a transaction keeps working after its category is archived', async () => {
    const { deps } = await setup()
    const tx = await recordTransaction(deps, { ...spend, categoryId: 'food' })
    await deps.categories.save(
      Category.archive(
        Category.create({
          id: CategoryId.of('food'),
          name: 'food',
          type: 'expense',
        }),
      ),
    )

    const edited = await editTransaction(deps, {
      id: tx.id,
      description: 'still ok',
    })
    expect(categoryOf(edited)).toBe('food')
    // ...but it can't be re-assigned to the archived category from another one.
    const cleared = await editTransaction(deps, {
      id: tx.id,
      categoryId: undefined,
    })
    expect(categoryOf(cleared)).toBeUndefined()
    expect(
      await errorCodeOf(
        editTransaction(deps, { id: tx.id, categoryId: 'food' }),
      ),
    ).toBe('RULE_VIOLATION')
  })

  test('omitting categoryId keeps it, and transfers cannot get one', async () => {
    const { deps } = await setup()
    const tx = await recordTransaction(deps, { ...spend, categoryId: 'food' })
    const kept = await editTransaction(deps, { id: tx.id, amount: 600 })
    expect(categoryOf(kept)).toBe('food')

    const move = await recordTransaction(deps, {
      type: 'transfer',
      amount: 100,
      fromAccountId: 'cash',
      toAccountId: 'bank',
      occurredAt: when,
    })
    expect(
      await errorCodeOf(
        editTransaction(deps, { id: move.id, categoryId: 'food' }),
      ),
    ).toBe('INVALID_TRANSACTION')
  })

  test('invalid changes are rejected and nothing is saved', async () => {
    const { deps } = await setup()
    const tx = await recordTransaction(deps, spend)
    expect(
      await errorCodeOf(editTransaction(deps, { id: tx.id, amount: 0 })),
    ).toBe('INVALID_TRANSACTION')
    expect((await deps.transactions.findById(tx.id))?.amount.amount).toBe(500)
  })
})

describe('deleteTransaction', () => {
  test('soft-deletes with the clock time', async () => {
    const { deps } = await setup()
    const tx = await recordTransaction(deps, spend)
    deps.clock.set(at('2026-01-12T00:00:00Z'))

    const removed = await deleteTransaction(deps, { id: tx.id })
    expect(removed.deletedAt?.equals(at('2026-01-12T00:00:00Z'))).toBe(true)
    expect(await listTransactions(deps)).toHaveLength(0)
    expect(await listTransactions(deps, { includeDeleted: true })).toHaveLength(
      1,
    )
  })

  test('rejects missing transactions', async () => {
    const { deps } = await setup()
    expect(await errorCodeOf(deleteTransaction(deps, { id: 'nope' }))).toBe(
      'NOT_FOUND',
    )
  })

  test('deleting again keeps the original deletion', async () => {
    const { deps } = await setup()
    const tx = await recordTransaction(deps, spend)
    deps.clock.set(at('2026-01-12T00:00:00Z'))
    await deleteTransaction(deps, { id: tx.id })
    deps.clock.set(at('2030-01-01T00:00:00Z'))

    const again = await deleteTransaction(deps, { id: tx.id })
    expect(again.deletedAt?.equals(at('2026-01-12T00:00:00Z'))).toBe(true)
  })
})

describe('listTransactions', () => {
  test('translates its input into repository filters', async () => {
    const { deps } = await setup()
    const jan1 = at('2026-01-01T00:00:00Z')
    const jan2 = at('2026-01-02T00:00:00Z')
    const jan3 = at('2026-01-03T00:00:00Z')
    const a = await recordTransaction(deps, {
      ...spend,
      occurredAt: jan1,
      categoryId: 'food',
    })
    const b = await recordTransaction(deps, {
      ...spend,
      occurredAt: jan2,
      accountId: 'bank',
    })
    const c = await recordTransaction(deps, { ...spend, occurredAt: jan3 })
    const ids = async (input?: Parameters<typeof listTransactions>[1]) =>
      (await listTransactions(deps, input)).map((t) => String(t.id))

    expect(await ids()).toEqual([c.id, b.id, a.id])
    expect(await ids({ accountId: 'bank' })).toEqual([b.id])
    expect(await ids({ categoryId: 'food' })).toEqual([a.id])
    expect(await ids({ from: jan2, to: jan3 })).toEqual([b.id])

    await deleteTransaction(deps, { id: c.id })
    expect(await ids()).toEqual([b.id, a.id])
    expect(await ids({ includeDeleted: true })).toEqual([c.id, b.id, a.id])
  })
})

describe('recording with a client id', () => {
  test('sending the same entry twice records it once', async () => {
    const { deps } = await setup()
    const input = {
      id: 'tx-from-phone',
      type: 'expense',
      amount: 500,
      accountId: 'cash',
      occurredAt: when,
    } as const
    const first = await recordTransaction(deps, input)
    const again = await recordTransaction(deps, input)

    expect(again.id).toBe(first.id)
    expect(await listTransactions(deps, {})).toHaveLength(1)
  })
})
