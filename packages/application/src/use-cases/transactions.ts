import {
  AccountId,
  CategoryId,
  Money,
  Transaction,
  TransactionId,
  type TransactionChanges,
} from '@daily-finance/domain'

import { ApplicationError } from '../errors'
import type { Deps, TransactionFilter } from '../ports'
import { requireActiveAccount, requireUsableCategory } from './references'

type RecordTransactionInput = Readonly<{
  /** Supply one to make a retry safe: an entry with this id is recorded once. */
  id?: string
  /** Paise, positive. */
  amount: number
  description?: string
  occurredAt: Temporal.Instant
}> &
  (
    | Readonly<{
        type: 'income' | 'expense'
        accountId: string
        categoryId?: string
      }>
    | Readonly<{ type: 'transfer'; fromAccountId: string; toAccountId: string }>
  )

export async function recordTransaction(
  deps: Deps,
  input: RecordTransactionInput,
): Promise<Transaction> {
  const id = TransactionId.of(input.id ?? deps.ids.next())
  if (input.id !== undefined) {
    const existing = await deps.transactions.findById(id)
    if (existing) return existing
  }
  const base = {
    id,
    amount: Money.create(input.amount),
    description: input.description,
    occurredAt: input.occurredAt,
  }
  const now = deps.clock.now()

  // Domain invariants first; then cross-entity checks.
  const tx =
    input.type === 'transfer'
      ? Transaction.create(
          {
            ...base,
            type: 'transfer',
            fromAccountId: AccountId.of(input.fromAccountId),
            toAccountId: AccountId.of(input.toAccountId),
          },
          now,
        )
      : Transaction.create(
          {
            ...base,
            type: input.type,
            accountId: AccountId.of(input.accountId),
            ...(input.categoryId === undefined
              ? {}
              : { categoryId: CategoryId.of(input.categoryId) }),
          },
          now,
        )

  if (tx.type === 'transfer') {
    await requireActiveAccount(deps, tx.fromAccountId)
    await requireActiveAccount(deps, tx.toAccountId)
  } else {
    await requireActiveAccount(deps, tx.accountId)
    if (tx.categoryId !== undefined) {
      await requireUsableCategory(deps, tx.categoryId, tx.type)
    }
  }

  await deps.transactions.save(tx)
  return tx
}

export type EditTransactionInput = Readonly<{
  id: string
  amount?: number
  occurredAt?: Temporal.Instant
  /** Key present with `undefined` clears it; omit the key to keep it. */
  description?: string | undefined
  /** Key present with `undefined` clears it; omit the key to keep it. */
  categoryId?: string | undefined
}>

export async function editTransaction(
  deps: Deps,
  input: EditTransactionInput,
): Promise<Transaction> {
  const tx = await deps.transactions.findById(TransactionId.of(input.id))
  if (!tx)
    throw new ApplicationError('NOT_FOUND', `Transaction ${input.id} not found`)

  const changes: TransactionChanges = {
    ...(input.amount === undefined
      ? {}
      : { amount: Money.create(input.amount) }),
    ...(input.occurredAt === undefined ? {} : { occurredAt: input.occurredAt }),
    ...('description' in input ? { description: input.description } : {}),
    ...('categoryId' in input
      ? {
          categoryId:
            input.categoryId === undefined
              ? undefined
              : CategoryId.of(input.categoryId),
        }
      : {}),
  }

  // The domain rejects deleted transactions and categories on transfers.
  const updated = Transaction.update(tx, changes, deps.clock.now())

  // Only a newly assigned category is checked, so an old transaction keeps
  // working after its category is archived.
  if (
    updated.type !== 'transfer' &&
    updated.categoryId !== undefined &&
    updated.categoryId !== (tx.type === 'transfer' ? undefined : tx.categoryId)
  ) {
    await requireUsableCategory(deps, updated.categoryId, updated.type)
  }

  await deps.transactions.save(updated)
  return updated
}

export async function deleteTransaction(
  deps: Deps,
  input: { id: string },
): Promise<Transaction> {
  const tx = await deps.transactions.findById(TransactionId.of(input.id))
  if (!tx)
    throw new ApplicationError('NOT_FOUND', `Transaction ${input.id} not found`)

  const removed = Transaction.remove(tx, deps.clock.now())
  if (removed !== tx) await deps.transactions.save(removed)
  return removed
}

type ListTransactionsInput = Readonly<{
  accountId?: string
  categoryId?: string
  from?: Temporal.Instant
  to?: Temporal.Instant
  includeDeleted?: boolean
}>

export function listTransactions(
  deps: Deps,
  input: ListTransactionsInput = {},
): Promise<Transaction[]> {
  const filter: TransactionFilter = {
    ...(input.accountId === undefined
      ? {}
      : { accountId: AccountId.of(input.accountId) }),
    ...(input.categoryId === undefined
      ? {}
      : { categoryId: CategoryId.of(input.categoryId) }),
    ...(input.from === undefined ? {} : { from: input.from }),
    ...(input.to === undefined ? {} : { to: input.to }),
    ...(input.includeDeleted === undefined
      ? {}
      : { includeDeleted: input.includeDeleted }),
  }
  return deps.transactions.list(filter)
}

/** Includes soft-deleted transactions, so an edit screen can show them. */
export async function getTransaction(
  deps: Deps,
  input: { id: string },
): Promise<Transaction> {
  const tx = await deps.transactions.findById(TransactionId.of(input.id))
  if (!tx)
    throw new ApplicationError('NOT_FOUND', `Transaction ${input.id} not found`)
  return tx
}
