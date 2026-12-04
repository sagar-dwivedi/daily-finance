import { t, type UnwrapSchema } from 'elysia'

import { Description, Id, Instant, Paise } from './common'

/**
 * `id` is optional: a client that may retry (a phone that was offline) makes the
 * id itself, so sending the same entry twice records it once.
 */
const Money = { id: t.Optional(Id), amount: Paise, occurredAt: Instant }

/** Income and expense share one shape; only `type` differs. */
const AccountEntry = t.Object({
  ...Money,
  type: t.Union([t.Literal('income'), t.Literal('expense')]),
  accountId: Id,
  categoryId: t.Optional(Id),
  description: t.Optional(Description),
})

const Transfer = t.Object({
  ...Money,
  type: t.Literal('transfer'),
  fromAccountId: Id,
  toAccountId: Id,
  description: t.Optional(Description),
})

export const CreateTransactionBody = t.Union([AccountEntry, Transfer])

/**
 * Omitted keys keep their value. `null` clears `description` or `categoryId`
 * (JSON has no `undefined`).
 */
export const EditTransactionBody = t.Object({
  amount: t.Optional(Paise),
  occurredAt: t.Optional(Instant),
  description: t.Optional(t.Union([Description, t.Null()])),
  categoryId: t.Optional(t.Union([Id, t.Null()])),
})

export const TransactionListQuery = t.Object({
  accountId: t.Optional(Id),
  categoryId: t.Optional(Id),
  from: t.Optional(Instant),
  to: t.Optional(Instant),
  includeDeleted: t.Optional(t.Boolean()),
})

/** Flat shape: fields that don't apply to a type are null. */
export const TransactionResponse = t.Object({
  id: t.String(),
  type: t.Union([
    t.Literal('income'),
    t.Literal('expense'),
    t.Literal('transfer'),
  ]),
  amount: Paise,
  description: t.Nullable(t.String()),
  occurredAt: t.String(),
  createdAt: t.String(),
  updatedAt: t.String(),
  deletedAt: t.Nullable(t.String()),
  accountId: t.Nullable(t.String()),
  categoryId: t.Nullable(t.String()),
  fromAccountId: t.Nullable(t.String()),
  toAccountId: t.Nullable(t.String()),
})

export const TransactionListResponse = t.Array(TransactionResponse)

export type TransactionResponse = UnwrapSchema<typeof TransactionResponse>
