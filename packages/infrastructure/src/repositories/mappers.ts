import {
  Account,
  AccountId,
  Category,
  CategoryId,
  Money,
  Transaction,
  TransactionId,
} from '@daily-finance/domain'

import type { accounts, categories, transactions } from '../db/schema'
import { fromDbInstant, toDbInstant } from '../db/timestamps'

// Rows <-> domain objects. Rows are rebuilt through the domain's own
// constructors so stored data is re-validated, never cast.

export type AccountRow = typeof accounts.$inferSelect
export type CategoryRow = typeof categories.$inferSelect
export type TransactionRow = typeof transactions.$inferSelect

export function toAccountRow(account: Account): AccountRow {
  return {
    id: account.id,
    name: account.name,
    openingBalance: account.openingBalance.amount,
    archived: account.archived,
  }
}

export function toAccount(row: AccountRow): Account {
  const account = Account.create({
    id: AccountId.of(row.id),
    name: row.name,
    openingBalance: Money.create(row.openingBalance),
  })
  return row.archived ? Account.archive(account) : account
}

export function toCategoryRow(category: Category): CategoryRow {
  return {
    id: category.id,
    name: category.name,
    type: category.type,
    archived: category.archived,
  }
}

export function toCategory(row: CategoryRow): Category {
  const category = Category.create({
    id: CategoryId.of(row.id),
    name: row.name,
    type: row.type,
  })
  return row.archived ? Category.archive(category) : category
}

export function toTransactionRow(tx: Transaction): TransactionRow {
  const common = {
    id: tx.id,
    amount: tx.amount.amount,
    description: tx.description ?? null,
    occurredAt: toDbInstant(tx.occurredAt),
    createdAt: toDbInstant(tx.createdAt),
    updatedAt: toDbInstant(tx.updatedAt),
    deletedAt: tx.deletedAt ? toDbInstant(tx.deletedAt) : null,
  }

  if (tx.type === 'transfer') {
    return {
      ...common,
      type: 'transfer',
      accountId: null,
      categoryId: null,
      fromAccountId: tx.fromAccountId,
      toAccountId: tx.toAccountId,
    }
  }

  return {
    ...common,
    type: tx.type,
    accountId: tx.accountId,
    categoryId: tx.categoryId ?? null,
    fromAccountId: null,
    toAccountId: null,
  }
}

function corrupt(row: TransactionRow, why: string): never {
  throw new Error(`Corrupt transaction row ${row.id}: ${why}`)
}

export function toTransaction(row: TransactionRow): Transaction {
  const base = {
    id: TransactionId.of(row.id),
    amount: Money.create(row.amount),
    ...(row.description === null ? {} : { description: row.description }),
    occurredAt: fromDbInstant(row.occurredAt),
    createdAt: fromDbInstant(row.createdAt),
    updatedAt: fromDbInstant(row.updatedAt),
    ...(row.deletedAt === null
      ? {}
      : { deletedAt: fromDbInstant(row.deletedAt) }),
  }

  if (row.type === 'transfer') {
    if (row.fromAccountId === null || row.toAccountId === null) {
      corrupt(row, 'transfer without both accounts')
    }
    if (row.accountId !== null || row.categoryId !== null) {
      corrupt(row, 'transfer with an account or category')
    }

    return Transaction.restore({
      ...base,
      type: 'transfer',
      fromAccountId: AccountId.of(row.fromAccountId),
      toAccountId: AccountId.of(row.toAccountId),
    })
  }

  if (row.accountId === null) corrupt(row, `${row.type} without an account`)
  if (row.fromAccountId !== null || row.toAccountId !== null) {
    corrupt(row, `${row.type} with transfer accounts`)
  }

  return Transaction.restore({
    ...base,
    type: row.type,
    accountId: AccountId.of(row.accountId),
    ...(row.categoryId === null
      ? {}
      : { categoryId: CategoryId.of(row.categoryId) }),
  })
}
