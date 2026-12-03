import { and, asc, desc, eq, gte, isNull, lt, or } from 'drizzle-orm'

import type { TransactionRepository } from '@daily-finance/application'

import type { Db } from '../db/connection'
import { transactions } from '../db/schema'
import { toDbInstant } from '../db/timestamps'
import { toTransaction, toTransactionRow } from './mappers'

export function createTransactionRepository(db: Db): TransactionRepository {
  return {
    async findById(id) {
      // Includes soft-deleted rows.
      const row = db
        .select()
        .from(transactions)
        .where(eq(transactions.id, id))
        .get()
      return row ? toTransaction(row) : undefined
    },

    async list(filter = {}) {
      const conditions = [
        ...(filter.includeDeleted === true
          ? []
          : [isNull(transactions.deletedAt)]),
        ...(filter.accountId === undefined
          ? []
          : [
              or(
                eq(transactions.accountId, filter.accountId),
                eq(transactions.fromAccountId, filter.accountId),
                eq(transactions.toAccountId, filter.accountId),
              ),
            ]),
        ...(filter.categoryId === undefined
          ? []
          : [eq(transactions.categoryId, filter.categoryId)]),
        ...(filter.from === undefined
          ? []
          : [gte(transactions.occurredAt, toDbInstant(filter.from))]),
        ...(filter.to === undefined
          ? []
          : [lt(transactions.occurredAt, toDbInstant(filter.to))]),
      ]

      return db
        .select()
        .from(transactions)
        .where(and(...conditions))
        .orderBy(
          desc(transactions.occurredAt),
          desc(transactions.createdAt),
          asc(transactions.id),
        )
        .all()
        .map(toTransaction)
    },

    async save(tx) {
      const { id: _id, ...changes } = toTransactionRow(tx)
      db.insert(transactions)
        .values({ id: tx.id, ...changes })
        .onConflictDoUpdate({ target: transactions.id, set: changes })
        .run()
    },
  }
}
