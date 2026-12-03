import { Account, AccountId, Money, Transaction } from '@daily-finance/domain'

import { ApplicationError } from '../errors'
import type { Deps } from '../ports'

export async function createAccount(
  deps: Deps,
  input: { name: string; /** Paise. */ openingBalance: number },
): Promise<Account> {
  const account = Account.create({
    id: AccountId.of(deps.ids.next()),
    name: input.name,
    openingBalance: Money.create(input.openingBalance),
  })
  await deps.accounts.save(account)
  return account
}

export function listAccounts(deps: Deps): Promise<Account[]> {
  return deps.accounts.list()
}

async function requireAccount(deps: Deps, id: string): Promise<Account> {
  const account = await deps.accounts.findById(AccountId.of(id))
  if (!account)
    throw new ApplicationError('NOT_FOUND', `Account ${id} not found`)
  return account
}

/** Opening balance plus the signed effect of every active transaction. */
export async function accountBalance(
  deps: Deps,
  input: { id: string },
): Promise<{ accountId: AccountId; balance: Money }> {
  const account = await requireAccount(deps, input.id)
  const transactions = await deps.transactions.list({ accountId: account.id })
  const balance = transactions.reduce(
    (sum, tx) => Money.add(sum, Transaction.effectOn(tx, account.id)),
    account.openingBalance,
  )
  return { accountId: account.id, balance }
}

/** Archived accounts keep their history but accept no new transactions. */
export async function archiveAccount(
  deps: Deps,
  input: { id: string },
): Promise<Account> {
  const archived = Account.archive(await requireAccount(deps, input.id))
  await deps.accounts.save(archived)
  return archived
}

export async function unarchiveAccount(
  deps: Deps,
  input: { id: string },
): Promise<Account> {
  const restored = Account.unarchive(await requireAccount(deps, input.id))
  await deps.accounts.save(restored)
  return restored
}
