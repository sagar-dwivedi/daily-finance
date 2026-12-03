import { and, eq, sql } from 'drizzle-orm'

import type { CategoryRepository } from '@daily-finance/application'

import type { Db } from '../db/connection'
import { categories } from '../db/schema'
import { toCategory, toCategoryRow } from './mappers'

export function createCategoryRepository(db: Db): CategoryRepository {
  return {
    async findById(id) {
      const row = db
        .select()
        .from(categories)
        .where(eq(categories.id, id))
        .get()
      return row ? toCategory(row) : undefined
    },

    async findByName(type, name) {
      // SQLite's lower() on both sides matches the unique index exactly
      // (it folds ASCII only).
      const row = db
        .select()
        .from(categories)
        .where(
          and(
            eq(categories.type, type),
            sql`lower(${categories.name}) = lower(${name})`,
          ),
        )
        .get()
      return row ? toCategory(row) : undefined
    },

    async list(filter = {}) {
      const conditions = [
        ...(filter.type === undefined
          ? []
          : [eq(categories.type, filter.type)]),
        ...(filter.includeArchived === true
          ? []
          : [eq(categories.archived, false)]),
      ]
      return db
        .select()
        .from(categories)
        .where(and(...conditions))
        .all()
        .map(toCategory)
    },

    async save(category) {
      const row = toCategoryRow(category)
      db.insert(categories)
        .values(row)
        .onConflictDoUpdate({
          target: categories.id,
          set: { name: row.name, type: row.type, archived: row.archived },
        })
        .run()
    },
  }
}
