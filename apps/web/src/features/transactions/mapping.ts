// Server-side only: converts form input to API bodies and API responses to
// view shapes. Pure apart from Temporal, so it can be tested directly.

import { formatDate, dayStart, instantToDateInput } from '#/lib/dates'
import { paiseToRupees, parseRupees } from '#/lib/money'
import type {
  AccountResponse,
  CategoryResponse,
  TransactionResponse,
} from '@daily-finance/contracts'

import type {
  EditTransaction,
  FormOptions,
  NewTransaction,
  TransactionDraft,
  TransactionRow,
} from './types'

export function toCreateBody(input: NewTransaction) {
  const common = {
    ...(input.id ? { id: input.id } : {}),
    amount: parseRupees(input.amount),
    occurredAt: dayStart(input.date),
    description: input.description.trim() || undefined,
  }
  if (input.kind === 'transfer') {
    return {
      ...common,
      type: 'transfer' as const,
      fromAccountId: input.fromAccountId,
      toAccountId: input.toAccountId,
    }
  }
  return {
    ...common,
    type: input.kind,
    accountId: input.accountId,
    categoryId: input.categoryId || undefined,
  }
}

/** Omitted keys keep the stored value; null clears description or category. */
export function toEditBody(input: EditTransaction) {
  return {
    amount: parseRupees(input.amount),
    occurredAt: dayStart(input.date),
    description: input.description.trim() || null,
    ...(input.kind === 'transfer'
      ? {}
      : { categoryId: input.categoryId || null }),
  }
}

export function toDraft(tx: TransactionResponse): TransactionDraft {
  return {
    id: tx.id,
    kind: tx.type,
    amount: paiseToRupees(tx.amount),
    date: instantToDateInput(tx.occurredAt),
    description: tx.description ?? '',
    accountId: tx.accountId ?? '',
    categoryId: tx.categoryId ?? '',
    fromAccountId: tx.fromAccountId ?? '',
    toAccountId: tx.toAccountId ?? '',
    deleted: tx.deletedAt !== null,
  }
}

export function toFormOptions(
  today: string,
  accounts: AccountResponse[],
  categories: CategoryResponse[],
): FormOptions {
  return {
    today,
    accounts: accounts.map((a) => ({
      id: a.id,
      name: a.name,
      archived: a.archived,
    })),
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type,
      archived: c.archived,
    })),
  }
}

export function toRow(
  tx: TransactionResponse,
  accountNames: Map<string, string>,
  categoryNames: Map<string, string>,
): TransactionRow {
  const name = (id: string | null) =>
    id === null ? '—' : (accountNames.get(id) ?? 'Unknown account')
  const accounts =
    tx.type === 'transfer'
      ? `${name(tx.fromAccountId)} → ${name(tx.toAccountId)}`
      : name(tx.accountId)
  const fallback =
    tx.type === 'transfer'
      ? 'Transfer'
      : tx.type === 'income'
        ? 'Income'
        : 'Expense'
  const category = tx.categoryId
    ? (categoryNames.get(tx.categoryId) ?? null)
    : null
  return {
    id: tx.id,
    kind: tx.type,
    // With no note, the category says more than "Expense" does.
    title: tx.description ?? category ?? fallback,
    day: instantToDateInput(tx.occurredAt),
    date: formatDate(tx.occurredAt),
    accounts,
    category,
    amount: tx.amount,
  }
}
