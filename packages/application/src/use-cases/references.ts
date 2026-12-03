import type {
  Account,
  AccountId,
  Category,
  CategoryId,
  CategoryType,
} from '@daily-finance/domain'

import { ApplicationError } from '../errors'
import type { Deps } from '../ports'

export async function requireActiveAccount(
  deps: Deps,
  id: AccountId,
): Promise<Account> {
  const account = await deps.accounts.findById(id)
  if (!account)
    throw new ApplicationError('NOT_FOUND', `Account ${id} not found`)
  if (account.archived) {
    throw new ApplicationError('RULE_VIOLATION', `Account ${id} is archived`)
  }
  return account
}

/** For attaching a category to a transaction: it must exist, be active, and match. */
export async function requireUsableCategory(
  deps: Deps,
  id: CategoryId,
  type: CategoryType,
): Promise<Category> {
  const category = await deps.categories.findById(id)
  if (!category)
    throw new ApplicationError('NOT_FOUND', `Category ${id} not found`)
  if (category.archived) {
    throw new ApplicationError('RULE_VIOLATION', `Category ${id} is archived`)
  }
  if (category.type !== type) {
    throw new ApplicationError(
      'RULE_VIOLATION',
      `Category ${id} is ${category.type}, not ${type}`,
    )
  }
  return category
}
