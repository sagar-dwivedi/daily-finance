import type {
  AccountResponse,
  CategoryResponse,
  TransactionResponse,
} from '@daily-finance/contracts'
import type { Account, Category, Transaction } from '@daily-finance/domain'

// Domain objects -> wire shapes. Branded ids and Temporal values never leave
// the API as-is.

export function toAccountResponse(account: Account): AccountResponse {
  return {
    id: account.id,
    name: account.name,
    openingBalance: account.openingBalance.amount,
    archived: account.archived,
  }
}

export function toCategoryResponse(category: Category): CategoryResponse {
  return {
    id: category.id,
    name: category.name,
    type: category.type,
    archived: category.archived,
  }
}

export function toTransactionResponse(tx: Transaction): TransactionResponse {
  const common = {
    id: tx.id,
    type: tx.type,
    amount: tx.amount.amount,
    description: tx.description ?? null,
    occurredAt: tx.occurredAt.toString(),
    createdAt: tx.createdAt.toString(),
    updatedAt: tx.updatedAt.toString(),
    deletedAt: tx.deletedAt?.toString() ?? null,
  }

  if (tx.type === 'transfer') {
    return {
      ...common,
      accountId: null,
      categoryId: null,
      fromAccountId: tx.fromAccountId,
      toAccountId: tx.toAccountId,
    }
  }

  return {
    ...common,
    accountId: tx.accountId,
    categoryId: tx.categoryId ?? null,
    fromAccountId: null,
    toAccountId: null,
  }
}
