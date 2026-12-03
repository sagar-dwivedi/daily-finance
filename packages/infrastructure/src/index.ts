import type {
  AccountRepository,
  CategoryRepository,
  TransactionRepository,
} from '@daily-finance/application'

import type { Db } from './db/connection'
import { createAccountRepository } from './repositories/accounts'
import { createCategoryRepository } from './repositories/categories'
import { createTransactionRepository } from './repositories/transactions'

export { openDatabase, type DatabaseHandle, type Db } from './db/connection'
export { runMigrations } from './db/migrate'

export function createSqliteRepositories(db: Db): Readonly<{
  accounts: AccountRepository
  categories: CategoryRepository
  transactions: TransactionRepository
}> {
  return {
    accounts: createAccountRepository(db),
    categories: createCategoryRepository(db),
    transactions: createTransactionRepository(db),
  }
}
