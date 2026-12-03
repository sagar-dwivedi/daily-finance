import type {
  Account,
  AccountId,
  Category,
  CategoryId,
  CategoryType,
  Transaction,
  TransactionId,
} from '@daily-finance/domain'

import type {
  AccountRepository,
  CategoryFilter,
  CategoryRepository,
  TransactionFilter,
  TransactionRepository,
} from '../ports'

export type Repositories = Readonly<{
  accounts: AccountRepository
  categories: CategoryRepository
  transactions: TransactionRepository
}>

function accounts(): AccountRepository {
  const rows = new Map<AccountId, Account>()
  return {
    findById: async (id) => rows.get(id),
    list: async () => [...rows.values()],
    save: async (account) => {
      rows.set(account.id, account)
    },
  }
}

// Same policy as SQLite's lower() used by the unique index: ASCII letters only.
// Non-ASCII letters are compared exactly, so 'Café' and 'CAFÉ' differ.
function foldAscii(value: string): string {
  return value.replace(/[A-Z]/g, (letter) => letter.toLowerCase())
}

function categories(): CategoryRepository {
  const rows = new Map<CategoryId, Category>()
  return {
    findById: async (id) => rows.get(id),
    findByName: async (type: CategoryType, name: string) =>
      [...rows.values()].find(
        (c) => c.type === type && foldAscii(c.name) === foldAscii(name),
      ),
    list: async (filter: CategoryFilter = {}) =>
      [...rows.values()].filter(
        (c) =>
          (filter.type === undefined || c.type === filter.type) &&
          (filter.includeArchived === true || !c.archived),
      ),
    save: async (category) => {
      rows.set(category.id, category)
    },
  }
}

function touches(tx: Transaction, accountId: AccountId): boolean {
  return tx.type === 'transfer'
    ? tx.fromAccountId === accountId || tx.toAccountId === accountId
    : tx.accountId === accountId
}

function matches(tx: Transaction, f: TransactionFilter): boolean {
  if (tx.deletedAt && f.includeDeleted !== true) return false
  if (f.accountId !== undefined && !touches(tx, f.accountId)) return false
  if (f.categoryId !== undefined) {
    if (tx.type === 'transfer' || tx.categoryId !== f.categoryId) return false
  }
  if (f.from && Temporal.Instant.compare(tx.occurredAt, f.from) < 0)
    return false
  if (f.to && Temporal.Instant.compare(tx.occurredAt, f.to) >= 0) return false
  return true
}

function newestFirst(a: Transaction, b: Transaction): number {
  return (
    Temporal.Instant.compare(b.occurredAt, a.occurredAt) ||
    Temporal.Instant.compare(b.createdAt, a.createdAt) ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  )
}

function transactions(): TransactionRepository {
  const rows = new Map<TransactionId, Transaction>()
  return {
    findById: async (id) => rows.get(id),
    list: async (filter: TransactionFilter = {}) =>
      [...rows.values()]
        .filter((tx) => matches(tx, filter))
        .toSorted(newestFirst),
    save: async (tx) => {
      rows.set(tx.id, tx)
    },
  }
}

export function createInMemoryRepositories(): Repositories {
  return {
    accounts: accounts(),
    categories: categories(),
    transactions: transactions(),
  }
}
