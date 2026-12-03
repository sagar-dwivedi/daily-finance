import type { AccountId } from '../account/account'
import type { CategoryId } from '../category/category'
import { Money } from '../money/money'
import { DomainError } from '../shared/errors'

export type TransactionId = string & { readonly __brand: 'TransactionId' }

function invalid(message: string): never {
  throw new DomainError('INVALID_TRANSACTION', message)
}

export const TransactionId = {
  of(value: string): TransactionId {
    const id = value.trim()
    if (!id) invalid('Transaction id cannot be empty')

    // Branded ids can only be created via a cast, validated above.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    return id as TransactionId
  },
}

type Base = Readonly<{
  id: TransactionId
  /** Always positive; direction comes from `type`. */
  amount: Money
  description?: string
  /** When the event happened (user-supplied). */
  occurredAt: Temporal.Instant
  /** When it was recorded. */
  createdAt: Temporal.Instant
  /** Last edit; equals `createdAt` until edited. */
  updatedAt: Temporal.Instant
  /** Soft delete; absent means active. */
  deletedAt?: Temporal.Instant
}>

export type Income = Base &
  Readonly<{ type: 'income'; accountId: AccountId; categoryId?: CategoryId }>
export type Expense = Base &
  Readonly<{ type: 'expense'; accountId: AccountId; categoryId?: CategoryId }>
export type Transfer = Base &
  Readonly<{
    type: 'transfer'
    fromAccountId: AccountId
    toAccountId: AccountId
  }>

export type Transaction = Income | Expense | Transfer

type Common = Readonly<{
  id: TransactionId
  amount: Money
  description?: string
  occurredAt: Temporal.Instant
}>

export type NewTransaction = Common &
  (
    | Readonly<{
        type: 'income' | 'expense'
        accountId: AccountId
        categoryId?: CategoryId
      }>
    | Readonly<{
        type: 'transfer'
        fromAccountId: AccountId
        toAccountId: AccountId
      }>
  )

export type TransactionChanges = Readonly<{
  amount?: Money
  description?: string
  occurredAt?: Temporal.Instant
  /** Income/expense only. `undefined` clears it; omit the key to keep it. */
  categoryId?: CategoryId | undefined
}>

function assertPositive(amount: Money): void {
  if (!Money.isPositive(amount)) invalid('Amount must be positive')
}

function normalize(description: string | undefined): string | undefined {
  const trimmed = description?.trim()
  return trimmed ? trimmed : undefined
}

export const Transaction = {
  create(input: NewTransaction, now: Temporal.Instant): Transaction {
    assertPositive(input.amount)

    const base = {
      id: input.id,
      amount: input.amount,
      description: normalize(input.description),
      occurredAt: input.occurredAt,
      createdAt: now,
      updatedAt: now,
    }

    if (input.type === 'transfer') {
      if (input.fromAccountId === input.toAccountId) {
        invalid('Transfer accounts must be different')
      }

      return {
        ...base,
        type: 'transfer',
        fromAccountId: input.fromAccountId,
        toAccountId: input.toAccountId,
      }
    }

    return {
      ...base,
      type: input.type,
      accountId: input.accountId,
      categoryId: input.categoryId,
    }
  },

  /**
   * Rebuilds a stored transaction (e.g. from a database row) keeping its
   * timestamps, after re-checking the invariants. Does not touch the clock.
   */
  restore(tx: Transaction): Transaction {
    // Input comes from storage, so check at runtime what the types promise.
    if (typeof tx.id !== 'string' || !tx.id.trim()) {
      invalid('Stored transaction has no id')
    }
    if (
      !(tx.occurredAt instanceof Temporal.Instant) ||
      !(tx.createdAt instanceof Temporal.Instant) ||
      !(tx.updatedAt instanceof Temporal.Instant) ||
      (tx.deletedAt !== undefined &&
        !(tx.deletedAt instanceof Temporal.Instant))
    ) {
      invalid('Stored transaction timestamps must be instants')
    }
    assertPositive(tx.amount)

    switch (tx.type) {
      case 'income':
      case 'expense':
        if (!tx.accountId) invalid('Income and expense need an account')
        if ('fromAccountId' in tx || 'toAccountId' in tx) {
          invalid('Income and expense cannot have transfer accounts')
        }
        return tx
      case 'transfer':
        if ('accountId' in tx || 'categoryId' in tx) {
          invalid('Transfers cannot have an account or category field')
        }
        if (!tx.fromAccountId || !tx.toAccountId) {
          invalid('Transfers need both accounts')
        }
        if (tx.fromAccountId === tx.toAccountId) {
          invalid('Transfer accounts must be different')
        }
        return tx
      default:
        return invalid('Unknown transaction type')
    }
  },

  /** Cannot change `id`, `type` or `createdAt`; recreate to change the type. */
  update(
    tx: Transaction,
    changes: TransactionChanges,
    now: Temporal.Instant,
  ): Transaction {
    if (tx.deletedAt) invalid('Cannot update a deleted transaction')
    if ('categoryId' in changes && tx.type === 'transfer') {
      invalid('Transfers cannot have a category')
    }

    const amount = changes.amount ?? tx.amount
    const occurredAt = changes.occurredAt ?? tx.occurredAt
    assertPositive(amount)

    // Key omitted keeps the category; `undefined` clears it.
    const categoryChange =
      'categoryId' in changes ? { categoryId: changes.categoryId } : {}

    return {
      ...tx,
      amount,
      occurredAt,
      description:
        'description' in changes
          ? normalize(changes.description)
          : tx.description,
      updatedAt: now,
      ...categoryChange,
    }
  },

  /** Idempotent: removing a deleted transaction returns it unchanged. */
  remove(tx: Transaction, now: Temporal.Instant): Transaction {
    if (tx.deletedAt) return tx

    return { ...tx, deletedAt: now, updatedAt: now }
  },

  /** Signed effect on an account's balance; zero if deleted or unaffected. */
  effectOn(tx: Transaction, accountId: AccountId): Money {
    const { amount } = tx.amount
    if (tx.deletedAt) return Money.create(0)

    if (tx.type === 'transfer') {
      if (tx.fromAccountId === accountId) return Money.create(-amount)
      if (tx.toAccountId === accountId) return Money.create(amount)
      return Money.create(0)
    }

    const sign = tx.type === 'income' ? 1 : -1
    return Money.create(tx.accountId === accountId ? sign * amount : 0)
  },
}
