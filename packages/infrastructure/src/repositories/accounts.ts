import { eq } from 'drizzle-orm'

import type { AccountRepository } from '@daily-finance/application'

import type { Db } from '../db/connection'
import { accounts } from '../db/schema'
import { toAccount, toAccountRow } from './mappers'

export function createAccountRepository(db: Db): AccountRepository {
  return {
    async findById(id) {
      const row = db.select().from(accounts).where(eq(accounts.id, id)).get()
      return row ? toAccount(row) : undefined
    },

    async list() {
      return db.select().from(accounts).all().map(toAccount)
    },

    async save(account) {
      const row = toAccountRow(account)
      db.insert(accounts)
        .values(row)
        .onConflictDoUpdate({
          target: accounts.id,
          set: {
            name: row.name,
            openingBalance: row.openingBalance,
            archived: row.archived,
          },
        })
        .run()
    },
  }
}
