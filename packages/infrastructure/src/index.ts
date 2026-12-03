import type { Deps } from '@daily-finance/application'

import type { Db } from './db/connection'
import { createAccountRepository } from './repositories/accounts'
import { createCategoryRepository } from './repositories/categories'
import { createTransactionRepository } from './repositories/transactions'
import { randomIds, systemClock } from './system'

export { openDatabase, type DatabaseHandle, type Db } from './db/connection'
export { runMigrations } from './db/migrate'
export { randomIds, systemClock } from './system'

export function createSqliteRepositories(
  db: Db,
): Pick<Deps, 'accounts' | 'categories' | 'transactions'> {
  return {
    accounts: createAccountRepository(db),
    categories: createCategoryRepository(db),
    transactions: createTransactionRepository(db),
  }
}

/** Production wiring: SQLite repositories, the real clock and random ids. */
export function createDeps(db: Db): Deps {
  return {
    ...createSqliteRepositories(db),
    clock: systemClock,
    ids: randomIds,
  }
}
