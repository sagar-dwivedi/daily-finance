import { afterAll, describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { repositoryContract } from '@daily-finance/application/testing'
import {
  Account,
  AccountId,
  Category,
  CategoryId,
  Money,
  Transaction,
  TransactionId,
} from '@daily-finance/domain'

import {
  createSqliteRepositories,
  openDatabase,
  runMigrations,
  type DatabaseHandle,
} from './index'
import { toTransaction, type TransactionRow } from './repositories/mappers'

// Real SQLite on temporary on-disk files, removed after the run.
const dir = mkdtempSync(join(tmpdir(), 'daily-finance-'))
const handles: DatabaseHandle[] = []
let counter = 0

function freshPath(): string {
  return join(dir, `db-${++counter}.sqlite`)
}

function openMigrated(path = freshPath()): DatabaseHandle {
  const handle = openDatabase(path)
  handles.push(handle)
  runMigrations(handle.db)
  return handle
}

afterAll(() => {
  for (const handle of handles) {
    try {
      handle.close()
    } catch {
      // already closed by the test
    }
  }
  rmSync(dir, { recursive: true, force: true })
})

const at = (iso: string) => Temporal.Instant.from(iso)
const plain = (value: unknown): unknown => JSON.parse(JSON.stringify(value))

function writeMigrations(
  name: string,
  steps: ReadonlyArray<readonly [folder: string, sql: string]>,
): string {
  const root = join(dir, name)
  for (const [folder, sql] of steps) {
    mkdirSync(join(root, folder), { recursive: true })
    writeFileSync(join(root, folder, 'migration.sql'), sql)
  }
  return root
}

const tableExists = (handle: DatabaseHandle, name: string) =>
  handle.sqlite
    .query("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
    .all(name).length > 0

// ---- the shared behavioral specification --------------------------------

repositoryContract(() => createSqliteRepositories(openMigrated().db))

// ---- constraints, written as raw SQL so the domain can't pre-empt them ----

function seeded() {
  const handle = openMigrated()
  handle.sqlite.run(
    `INSERT INTO accounts (id, name, opening_balance) VALUES ('a', 'A', 0), ('b', 'B', 0)`,
  )
  handle.sqlite.run(
    `INSERT INTO categories (id, name, type) VALUES ('exp', 'Food', 'expense'), ('inc', 'Pay', 'income')`,
  )
  return handle
}

type Cols = Partial<{
  id: string
  type: string
  amount: number
  account_id: string | null
  category_id: string | null
  from_account_id: string | null
  to_account_id: string | null
}>

function insertTransaction(handle: DatabaseHandle, cols: Cols): void {
  const row = {
    id: 't',
    type: 'income',
    amount: 100,
    account_id: 'a',
    category_id: null,
    from_account_id: null,
    to_account_id: null,
    ...cols,
  }
  handle.sqlite.run(
    `INSERT INTO transactions
      (id, type, amount, occurred_at, created_at, updated_at,
       account_id, category_id, from_account_id, to_account_id)
     VALUES (?, ?, ?, '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z',
             '2026-01-01T00:00:00.000Z', ?, ?, ?, ?)`,
    [
      row.id,
      row.type,
      row.amount,
      row.account_id,
      row.category_id,
      row.from_account_id,
      row.to_account_id,
    ],
  )
}

describe('category constraints', () => {
  test('names are unique per type, ignoring case', () => {
    const handle = seeded()
    const insert = (id: string, name: string, type: string) =>
      handle.sqlite.run(
        `INSERT INTO categories (id, name, type) VALUES (?, ?, ?)`,
        [id, name, type],
      )
    expect(() => insert('x', 'food', 'expense')).toThrow(
      /categories_type_name_unique/,
    )
    expect(() => insert('y', 'FOOD', 'expense')).toThrow(
      /categories_type_name_unique/,
    )
    insert('z', 'Food', 'income') // same name, other type
  })

  test('only income and expense types are allowed', () => {
    const handle = seeded()
    expect(() =>
      handle.sqlite.run(
        `INSERT INTO categories (id, name, type) VALUES ('t', 'Moves', 'transfer')`,
      ),
    ).toThrow(/categories_type_valid/)
  })

  test('lower() folds ASCII only, and findByName agrees with the index', async () => {
    const handle = openMigrated()
    const { categories } = createSqliteRepositories(handle.db)
    await categories.save(
      Category.create({
        id: CategoryId.of('1'),
        name: 'Éclair',
        type: 'expense',
      }),
    )
    await categories.save(
      Category.create({
        id: CategoryId.of('2'),
        name: 'éclair',
        type: 'expense',
      }),
    )
    expect((await categories.findByName('expense', 'éclair'))?.id).toBe(
      CategoryId.of('2'),
    )
    expect((await categories.findByName('expense', 'ÉCLAIR'))?.id).toBe(
      CategoryId.of('1'),
    )
  })
})

describe('transaction constraints', () => {
  test('accepts a valid income, expense and transfer', () => {
    const handle = seeded()
    insertTransaction(handle, { id: '1', type: 'income', category_id: 'inc' })
    insertTransaction(handle, { id: '2', type: 'expense' })
    insertTransaction(handle, {
      id: '3',
      type: 'transfer',
      account_id: null,
      from_account_id: 'a',
      to_account_id: 'b',
    })
  })

  test('rejects an unknown type', () => {
    expect(() => insertTransaction(seeded(), { type: 'refund' })).toThrow(
      /CHECK constraint failed/,
    )
  })

  test('rejects non-positive amounts', () => {
    const handle = seeded()
    expect(() => insertTransaction(handle, { amount: 0 })).toThrow(
      /transactions_amount_positive/,
    )
    expect(() => insertTransaction(handle, { amount: -5 })).toThrow(
      /transactions_amount_positive/,
    )
  })

  test('rejects invalid account/category combinations', () => {
    const handle = seeded()
    const transfer = { type: 'transfer', account_id: null } as const
    const invalid: [string, Cols][] = [
      ['income without an account', { type: 'income', account_id: null }],
      ['expense without an account', { type: 'expense', account_id: null }],
      ['income with a from account', { from_account_id: 'a' }],
      ['expense with a to account', { type: 'expense', to_account_id: 'b' }],
      [
        'transfer with an account_id',
        { type: 'transfer', from_account_id: 'a', to_account_id: 'b' },
      ],
      [
        'transfer with a category',
        {
          ...transfer,
          from_account_id: 'a',
          to_account_id: 'b',
          category_id: 'exp',
        },
      ],
      ['transfer without a source', { ...transfer, to_account_id: 'b' }],
      ['transfer without a destination', { ...transfer, from_account_id: 'a' }],
      [
        'transfer to the same account',
        { ...transfer, from_account_id: 'a', to_account_id: 'a' },
      ],
    ]
    for (const [label, cols] of invalid) {
      expect(() => insertTransaction(handle, cols), label).toThrow(
        /transactions_shape/,
      )
    }
  })
})

describe('foreign keys', () => {
  test('missing references are rejected', () => {
    const handle = seeded()
    const missing: Cols[] = [
      { account_id: 'ghost' },
      { category_id: 'ghost' },
      {
        type: 'transfer',
        account_id: null,
        from_account_id: 'ghost',
        to_account_id: 'b',
      },
      {
        type: 'transfer',
        account_id: null,
        from_account_id: 'a',
        to_account_id: 'ghost',
      },
    ]
    for (const cols of missing) {
      expect(() => insertTransaction(handle, cols)).toThrow(
        /FOREIGN KEY constraint failed/,
      )
    }
  })

  test('referenced accounts and categories cannot be deleted', () => {
    const handle = seeded()
    insertTransaction(handle, { category_id: 'inc' })
    expect(() =>
      handle.sqlite.run(`DELETE FROM accounts WHERE id = 'a'`),
    ).toThrow(/FOREIGN KEY constraint failed/)
    expect(() =>
      handle.sqlite.run(`DELETE FROM categories WHERE id = 'inc'`),
    ).toThrow(/FOREIGN KEY constraint failed/)
  })

  test('are enforced on every connection', () => {
    const path = freshPath()
    const first = openMigrated(path)
    const second = openDatabase(path)
    handles.push(second)

    for (const handle of [first, second]) {
      expect(handle.sqlite.query('PRAGMA foreign_keys').get()).toEqual({
        foreign_keys: 1,
      })
      expect(() => insertTransaction(handle, { account_id: 'ghost' })).toThrow(
        /FOREIGN KEY constraint failed/,
      )
    }
  })
})

describe('migrations', () => {
  test('are applied once and are safe to run again', () => {
    const handle = openMigrated()
    const applied = () =>
      handle.sqlite
        .query('SELECT count(*) AS n FROM __drizzle_migrations')
        .get()
    const before = applied()
    runMigrations(handle.db)
    runMigrations(handle.db)
    expect(applied()).toEqual(before)
    expect(before).toEqual({ n: 2 })
  })

  test('create the tables and partial indexes', () => {
    const names = openMigrated()
      .sqlite.query<{ name: string }, []>(
        `SELECT name FROM sqlite_master WHERE type IN ('table', 'index')`,
      )
      .all()
      .map((row) => row.name)
    for (const name of [
      'accounts',
      'categories',
      'transactions',
      'categories_type_name_unique',
      'transactions_account_occurred',
      'transactions_from_account_occurred',
      'transactions_to_account_occurred',
      'transactions_category_occurred',
      'transactions_occurred',
    ]) {
      expect(names).toContain(name)
    }
  })
})

describe('persistence', () => {
  test('records survive closing and reopening the database', async () => {
    const path = freshPath()
    const first = openMigrated(path)
    const repos = createSqliteRepositories(first.db)

    const cash = AccountId.of('cash')
    const bank = AccountId.of('bank')
    const food = CategoryId.of('food')
    const account = Account.archive(
      Account.create({
        id: cash,
        name: 'Cash',
        openingBalance: Money.create(1500),
      }),
    )
    const category = Category.create({
      id: food,
      name: 'Food',
      type: 'expense',
    })
    const spend = Transaction.create(
      {
        type: 'expense',
        id: TransactionId.of('e1'),
        accountId: cash,
        categoryId: food,
        description: 'lunch',
        amount: Money.create(500),
        occurredAt: at('2026-01-09T00:00:00Z'),
      },
      at('2026-01-10T10:00:00Z'),
    )
    const moved = Transaction.remove(
      Transaction.create(
        {
          type: 'transfer',
          id: TransactionId.of('t1'),
          fromAccountId: cash,
          toAccountId: bank,
          amount: Money.create(2000),
          occurredAt: at('2026-01-08T00:00:00Z'),
        },
        at('2026-01-10T10:00:00Z'),
      ),
      at('2026-01-11T10:00:00Z'),
    )
    await repos.accounts.save(account)
    await repos.accounts.save(
      Account.create({
        id: bank,
        name: 'Bank',
        openingBalance: Money.create(0),
      }),
    )
    await repos.categories.save(category)
    await repos.transactions.save(spend)
    await repos.transactions.save(moved)
    first.close()

    const reopened = openDatabase(path)
    handles.push(reopened)
    runMigrations(reopened.db)
    const again = createSqliteRepositories(reopened.db)
    expect(plain(await again.accounts.findById(cash))).toEqual(plain(account))
    expect(plain(await again.categories.findById(food))).toEqual(
      plain(category),
    )
    expect(plain(await again.transactions.findById(spend.id))).toEqual(
      plain(spend),
    )
    expect(plain(await again.transactions.findById(moved.id))).toEqual(
      plain(moved),
    )
    expect(await again.transactions.list()).toHaveLength(1)
  })
})

const makeIncome = (id: string, occurredAt: string) =>
  Transaction.create(
    {
      type: 'income',
      id: TransactionId.of(id),
      accountId: AccountId.of('a'),
      amount: Money.create(100),
      occurredAt: at(occurredAt),
    },
    at('2026-01-10T10:00:00Z'),
  )

describe('storage format', () => {
  test('timestamps are stored with fixed millisecond precision', async () => {
    const handle = seeded()
    const { transactions } = createSqliteRepositories(handle.db)
    await transactions.save(makeIncome('whole', '2026-01-09T00:00:00Z'))
    await transactions.save(makeIncome('millis', '2026-01-09T00:00:00.250Z'))
    await transactions.save(
      makeIncome('nanos', '2026-01-09T00:00:00.123456789Z'),
    )

    const stored = Object.fromEntries(
      handle.sqlite
        .query<{ id: string; occurred_at: string; created_at: string }, []>(
          'SELECT id, occurred_at, created_at FROM transactions',
        )
        .all()
        .map((row) => [row.id, row] as const),
    )
    expect(stored.whole?.occurred_at).toBe('2026-01-09T00:00:00.000Z')
    expect(stored.millis?.occurred_at).toBe('2026-01-09T00:00:00.250Z')
    expect(stored.nanos?.occurred_at).toBe('2026-01-09T00:00:00.123Z')
    expect(stored.whole?.created_at).toBe('2026-01-10T10:00:00.000Z')
  })

  test('money is stored as integer paise', async () => {
    const handle = seeded()
    const { transactions } = createSqliteRepositories(handle.db)
    await transactions.save(
      Transaction.create(
        {
          type: 'income',
          id: TransactionId.of('m'),
          accountId: AccountId.of('a'),
          amount: Money.create(2550),
          occurredAt: at('2026-01-09T00:00:00Z'),
        },
        at('2026-01-10T10:00:00Z'),
      ),
    )
    expect(
      handle.sqlite
        .query(`SELECT amount, typeof(amount) AS t FROM transactions`)
        .get(),
    ).toEqual({
      amount: 2550,
      t: 'integer',
    })
  })
})

describe('row mapping', () => {
  const row: TransactionRow = {
    id: 'x',
    type: 'income',
    amount: 100,
    description: null,
    occurredAt: '2026-01-01T00:00:00.000Z',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
    accountId: 'a',
    categoryId: null,
    fromAccountId: null,
    toAccountId: null,
  }

  test('a valid row is rebuilt', () => {
    expect(toTransaction(row).type).toBe('income')
  })

  test('malformed rows are rejected instead of cast', () => {
    const bad: TransactionRow[] = [
      { ...row, accountId: null },
      { ...row, toAccountId: 'b' },
      {
        ...row,
        type: 'transfer',
        accountId: 'a',
        fromAccountId: 'a',
        toAccountId: 'b',
      },
      {
        ...row,
        type: 'transfer',
        accountId: null,
        fromAccountId: 'a',
        toAccountId: null,
      },
      {
        ...row,
        type: 'transfer',
        accountId: null,
        fromAccountId: 'a',
        toAccountId: 'a',
      },
      { ...row, amount: 0 },
    ]
    for (const r of bad) expect(() => toTransaction(r)).toThrow()
  })
})

describe('migration failures', () => {
  test('a failing migration rolls back, is not recorded, and applies on retry', () => {
    const folder = writeMigrations('retry', [
      ['20260101000000_probe', 'CREATE TABLE probe (id TEXT PRIMARY KEY);'],
      [
        '20260102000000_broken',
        'CREATE TABLE half (id TEXT);\n--> statement-breakpoint\nINSERT INTO missing_table VALUES (1);',
      ],
    ])
    const handle = openDatabase(freshPath())
    handles.push(handle)

    expect(() => runMigrations(handle.db, folder)).toThrow()
    expect(tableExists(handle, 'half')).toBe(false)

    // Fix the broken step and retry: it runs, so it was never recorded.
    writeFileSync(
      join(folder, '20260102000000_broken', 'migration.sql'),
      'CREATE TABLE half (id TEXT);',
    )
    runMigrations(handle.db, folder)
    expect(tableExists(handle, 'half')).toBe(true)
  })

  test('opening a database or building repositories never migrates it', () => {
    const handle = openDatabase(freshPath())
    handles.push(handle)
    createSqliteRepositories(handle.db)
    expect(tableExists(handle, 'accounts')).toBe(false)
    expect(tableExists(handle, '__drizzle_migrations')).toBe(false)
  })
})

describe('timestamp format constraints', () => {
  test('only the fixed-width UTC millisecond format is accepted', () => {
    const handle = openMigrated()
    handle.sqlite.run(
      "INSERT INTO accounts (id, name, opening_balance) VALUES ('cash', 'Cash', 0)",
    )
    const insert = (occurredAt: string, deletedAt: string | null = null) =>
      handle.sqlite.run(
        `INSERT INTO transactions (id, type, amount, occurred_at, created_at, updated_at, deleted_at, account_id)
         VALUES (?, 'expense', 100, ?, '2026-01-10T10:00:00.000Z', '2026-01-10T10:00:00.000Z', ?, 'cash')`,
        [crypto.randomUUID(), occurredAt, deletedAt],
      )

    expect(() => insert('2026-01-10T10:00:00.000Z')).not.toThrow()
    expect(() =>
      insert('2026-01-10T10:00:00.000Z', '2026-01-11T10:00:00.000Z'),
    ).not.toThrow()
    expect(() => insert('2026-01-10T10:00:00Z')).toThrow()
    expect(() => insert('2026-01-10 10:00:00.000Z')).toThrow()
    expect(() => insert('2026-01-10T10:00:00.000+05:30')).toThrow()
    expect(() => insert('2026-01-10T10:00:00.0000Z')).toThrow()
    expect(() => insert('2026-01-10T10:00:00.000Z', '')).toThrow()
  })
})
