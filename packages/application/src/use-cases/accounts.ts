import { Account, AccountId, Money } from '@daily-finance/domain'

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
