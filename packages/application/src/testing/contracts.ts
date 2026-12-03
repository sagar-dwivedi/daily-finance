import { describe, expect, test } from 'bun:test'

import {
  Account,
  AccountId,
  Category,
  CategoryId,
  Money,
  Transaction,
  TransactionId,
} from '@daily-finance/domain'

import type { Repositories } from './in-memory'

// Every repository implementation (in-memory, SQLite, ...) must pass this.
// Accounts and categories are saved first because real databases enforce
// foreign keys.

const at = (iso: string) => Temporal.Instant.from(iso)
// Round-trip comparison that ignores Temporal object identity.
const plain = (value: unknown): unknown => JSON.parse(JSON.stringify(value))

const ids = (items: readonly { id: string }[]): string[] =>
  items.map((item) => item.id).toSorted()

const cash = AccountId.of('cash')
const bank = AccountId.of('bank')
const food = CategoryId.of('food')
const salary = CategoryId.of('salary')

async function seed(r: Repositories) {
  await r.accounts.save(
    Account.create({ id: cash, name: 'Cash', openingBalance: Money.create(0) }),
  )
  await r.accounts.save(
    Account.create({ id: bank, name: 'Bank', openingBalance: Money.create(0) }),
  )
  await r.categories.save(
    Category.create({ id: food, name: 'Food', type: 'expense' }),
  )
  await r.categories.save(
    Category.create({ id: salary, name: 'Salary', type: 'income' }),
  )
}

const expense = (
  id: string,
  opts: {
    occurredAt?: string
    createdAt?: string
    categoryId?: CategoryId
  } = {},
) =>
  Transaction.create(
    {
      type: 'expense',
      id: TransactionId.of(id),
      accountId: cash,
      amount: Money.create(500),
      occurredAt: at(opts.occurredAt ?? '2026-01-05T00:00:00Z'),
      ...(opts.categoryId ? { categoryId: opts.categoryId } : {}),
    },
    at(opts.createdAt ?? '2026-01-06T00:00:00Z'),
  )

const transfer = (id: string) =>
  Transaction.create(
    {
      type: 'transfer',
      id: TransactionId.of(id),
      fromAccountId: cash,
      toAccountId: bank,
      amount: Money.create(2000),
      occurredAt: at('2026-01-05T00:00:00Z'),
    },
    at('2026-01-06T00:00:00Z'),
  )

export function repositoryContract(
  make: () => Repositories | Promise<Repositories>,
): void {
  describe('AccountRepository', () => {
    test('round-trips and updates by id', async () => {
      const { accounts } = await make()
      const account = Account.create({
        id: cash,
        name: 'Cash',
        openingBalance: Money.create(1000),
      })
      expect(await accounts.findById(cash)).toBeUndefined()

      await accounts.save(account)
      expect(plain(await accounts.findById(cash))).toEqual(plain(account))

      await accounts.save(Account.archive(account))
      expect((await accounts.findById(cash))?.archived).toBe(true)
      expect(await accounts.list()).toHaveLength(1)
    })

    test('list returns every account', async () => {
      const r = await make()
      await seed(r)
      expect(ids(await r.accounts.list())).toEqual(['bank', 'cash'])
    })
  })

  describe('CategoryRepository', () => {
    test('round-trips and updates by id', async () => {
      const { categories } = await make()
      const category = Category.create({
        id: food,
        name: 'Food',
        type: 'expense',
      })
      expect(await categories.findById(food)).toBeUndefined()

      await categories.save(category)
      expect(plain(await categories.findById(food))).toEqual(plain(category))

      await categories.save(Category.rename(category, 'Dining'))
      expect((await categories.findById(food))?.name).toBe('Dining')
      expect(await categories.list()).toHaveLength(1)
    })

    test('findByName is case-insensitive and scoped to a type', async () => {
      const { categories } = await make()
      await categories.save(
        Category.create({ id: food, name: 'Food', type: 'expense' }),
      )
      expect((await categories.findByName('expense', 'fOOd'))?.id).toBe(food)
      expect(await categories.findByName('income', 'Food')).toBeUndefined()
      expect(await categories.findByName('expense', 'Travel')).toBeUndefined()
    })

    test('name case folding is ASCII-only, so non-ASCII letters stay distinct', async () => {
      const { categories } = await make()
      const cafe = CategoryId.of('cafe')
      await categories.save(
        Category.create({ id: cafe, name: 'Café', type: 'expense' }),
      )
      expect((await categories.findByName('expense', 'CAFé'))?.id).toBe(cafe)
      expect(await categories.findByName('expense', 'CAFÉ')).toBeUndefined()
    })

    test('list filters by type and hides archived unless asked', async () => {
      const { categories } = await make()
      const archived = Category.archive(
        Category.create({
          id: CategoryId.of('old'),
          name: 'Old',
          type: 'expense',
        }),
      )
      await categories.save(
        Category.create({ id: food, name: 'Food', type: 'expense' }),
      )
      await categories.save(
        Category.create({ id: salary, name: 'Salary', type: 'income' }),
      )
      await categories.save(archived)

      const listed = async (f?: Parameters<typeof categories.list>[0]) =>
        ids(await categories.list(f))
      expect(await listed()).toEqual(['food', 'salary'])
      expect(await listed({ type: 'expense' })).toEqual(['food'])
      expect(await listed({ includeArchived: true })).toEqual([
        'food',
        'old',
        'salary',
      ])
      expect(await listed({ type: 'expense', includeArchived: true })).toEqual([
        'food',
        'old',
      ])
    })
  })

  describe('TransactionRepository', () => {
    test('round-trips every transaction type', async () => {
      const r = await make()
      await seed(r)
      const withCategory = expense('e1', { categoryId: food })
      const income = Transaction.create(
        {
          type: 'income',
          id: TransactionId.of('i1'),
          accountId: bank,
          categoryId: salary,
          description: 'pay',
          amount: Money.create(90000),
          occurredAt: at('2026-01-01T09:30:00.250Z'),
        },
        at('2026-01-02T00:00:00Z'),
      )
      const moved = transfer('t1')
      for (const tx of [withCategory, income, moved]) {
        await r.transactions.save(tx)
        expect(plain(await r.transactions.findById(tx.id))).toEqual(plain(tx))
      }
      expect(
        await r.transactions.findById(TransactionId.of('nope')),
      ).toBeUndefined()
    })

    test('save updates in place and keeps soft-deleted rows findable', async () => {
      const r = await make()
      await seed(r)
      const tx = expense('e1')
      await r.transactions.save(tx)

      const edited = Transaction.update(
        tx,
        { amount: Money.create(700), description: 'lunch' },
        at('2026-01-07T00:00:00Z'),
      )
      await r.transactions.save(edited)
      expect(plain(await r.transactions.findById(tx.id))).toEqual(plain(edited))
      expect(await r.transactions.list()).toHaveLength(1)

      const removed = Transaction.remove(edited, at('2026-01-08T00:00:00Z'))
      await r.transactions.save(removed)
      expect(plain(await r.transactions.findById(tx.id))).toEqual(
        plain(removed),
      )
      expect(await r.transactions.list()).toHaveLength(0)
      expect(await r.transactions.list({ includeDeleted: true })).toHaveLength(
        1,
      )
    })

    test('accountId matches account, from and to', async () => {
      const r = await make()
      await seed(r)
      await r.transactions.save(expense('e1'))
      await r.transactions.save(transfer('t1'))
      const forAccount = async (accountId: AccountId) =>
        ids(await r.transactions.list({ accountId }))
      expect(await forAccount(cash)).toEqual(['e1', 't1'])
      expect(await forAccount(bank)).toEqual(['t1'])
    })

    test('categoryId filters income and expense', async () => {
      const r = await make()
      await seed(r)
      await r.transactions.save(expense('e1', { categoryId: food }))
      await r.transactions.save(expense('e2'))
      await r.transactions.save(transfer('t1'))
      const found = await r.transactions.list({ categoryId: food })
      expect(ids(found)).toEqual(['e1'])
    })

    test('from is inclusive and to is exclusive on occurredAt', async () => {
      const r = await make()
      await seed(r)
      await r.transactions.save(
        expense('jan1', { occurredAt: '2026-01-01T00:00:00Z' }),
      )
      await r.transactions.save(
        expense('jan2', { occurredAt: '2026-01-02T00:00:00Z' }),
      )
      await r.transactions.save(
        expense('jan3', { occurredAt: '2026-01-03T00:00:00Z' }),
      )
      const found = await r.transactions.list({
        from: at('2026-01-02T00:00:00Z'),
        to: at('2026-01-03T00:00:00Z'),
      })
      expect(ids(found)).toEqual(['jan2'])
    })

    test('orders newest first, then by createdAt desc, then id asc', async () => {
      const r = await make()
      await seed(r)
      await r.transactions.save(
        expense('old', { occurredAt: '2026-01-01T00:00:00Z' }),
      )
      await r.transactions.save(
        expense('new', { occurredAt: '2026-01-09T00:00:00Z' }),
      )
      await r.transactions.save(
        expense('same-b', {
          occurredAt: '2026-01-05T00:00:00Z',
          createdAt: '2026-01-06T00:00:00Z',
        }),
      )
      await r.transactions.save(
        expense('same-a', {
          occurredAt: '2026-01-05T00:00:00Z',
          createdAt: '2026-01-06T00:00:00Z',
        }),
      )
      await r.transactions.save(
        expense('same-late', {
          occurredAt: '2026-01-05T00:00:00Z',
          createdAt: '2026-01-07T00:00:00Z',
        }),
      )
      expect((await r.transactions.list()).map((t) => String(t.id))).toEqual([
        'new',
        'same-late',
        'same-a',
        'same-b',
        'old',
      ])
    })
  })
}
