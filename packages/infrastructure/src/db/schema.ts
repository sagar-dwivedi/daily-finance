import { sql } from 'drizzle-orm'
import {
  check,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
  type SQLiteColumn,
} from 'drizzle-orm/sqlite-core'

// Money is integer paise. Timestamps are UTC strings with fixed millisecond
// precision (see ./timestamps), so text order equals time order.
// Deletes are never cascaded: archiving and soft deletion are the mechanisms.

// Matches toDbInstant exactly, e.g. 2026-01-10T10:00:00.000Z. GLOB patterns are
// fixed-width here, so this also fixes the length.
function instantFormat(column: SQLiteColumn) {
  return sql`${column} GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9].[0-9][0-9][0-9]Z'`
}

export const accounts = sqliteTable(
  'accounts',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    openingBalance: integer('opening_balance').notNull(),
    archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [check('accounts_archived_bool', sql`${t.archived} IN (0, 1)`)],
)

export const categories = sqliteTable(
  'categories',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    type: text('type', { enum: ['income', 'expense'] }).notNull(),
    archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [
    check('categories_type_valid', sql`${t.type} IN ('income', 'expense')`),
    check('categories_archived_bool', sql`${t.archived} IN (0, 1)`),
    // Names are unique per type, ignoring case; archived rows still count.
    uniqueIndex('categories_type_name_unique').on(
      t.type,
      sql`lower(${t.name})`,
    ),
  ],
)

export const transactions = sqliteTable(
  'transactions',
  {
    id: text('id').primaryKey(),
    type: text('type', { enum: ['income', 'expense', 'transfer'] }).notNull(),
    amount: integer('amount').notNull(),
    description: text('description'),
    occurredAt: text('occurred_at').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    deletedAt: text('deleted_at'),
    // income / expense
    accountId: text('account_id').references(() => accounts.id, {
      onDelete: 'restrict',
    }),
    categoryId: text('category_id').references(() => categories.id, {
      onDelete: 'restrict',
    }),
    // transfer
    fromAccountId: text('from_account_id').references(() => accounts.id, {
      onDelete: 'restrict',
    }),
    toAccountId: text('to_account_id').references(() => accounts.id, {
      onDelete: 'restrict',
    }),
  },
  (t) => {
    const active = sql`${t.deletedAt} IS NULL`
    return [
      check(
        'transactions_type_valid',
        sql`${t.type} IN ('income', 'expense', 'transfer')`,
      ),
      check('transactions_amount_positive', sql`${t.amount} > 0`),
      check('transactions_occurred_format', instantFormat(t.occurredAt)),
      check('transactions_created_format', instantFormat(t.createdAt)),
      check('transactions_updated_format', instantFormat(t.updatedAt)),
      check(
        'transactions_deleted_format',
        sql`${t.deletedAt} IS NULL OR ${instantFormat(t.deletedAt)}`,
      ),
      check(
        'transactions_shape',
        sql`(
          ${t.type} IN ('income', 'expense')
            AND ${t.accountId} IS NOT NULL
            AND ${t.fromAccountId} IS NULL
            AND ${t.toAccountId} IS NULL
        ) OR (
          ${t.type} = 'transfer'
            AND ${t.accountId} IS NULL
            AND ${t.categoryId} IS NULL
            AND ${t.fromAccountId} IS NOT NULL
            AND ${t.toAccountId} IS NOT NULL
            AND ${t.fromAccountId} <> ${t.toAccountId}
        )`,
      ),
      index('transactions_account_occurred')
        .on(t.accountId, t.occurredAt)
        .where(active),
      index('transactions_from_account_occurred')
        .on(t.fromAccountId, t.occurredAt)
        .where(active),
      index('transactions_to_account_occurred')
        .on(t.toAccountId, t.occurredAt)
        .where(active),
      index('transactions_category_occurred')
        .on(t.categoryId, t.occurredAt)
        .where(active),
      index('transactions_occurred').on(t.occurredAt).where(active),
    ]
  },
)
