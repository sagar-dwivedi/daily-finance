import { DomainError } from '../errors'
import type { Money } from '../money/money'

export type AccountId = string & { readonly __brand: 'AccountId' }

export const AccountId = {
  of(value: string): AccountId {
    if (!value.trim()) {
      throw new DomainError('INVALID_ACCOUNT', 'Account id cannot be empty')
    }

    // Branded ids can only be created via a cast, validated above.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    return value as AccountId
  },
}

/** The account's currency is its opening balance's currency. */
export type Account = Readonly<{
  id: AccountId
  name: string
  openingBalance: Money
  archived: boolean
}>

export const Account = {
  create(input: {
    id: AccountId
    name: string
    openingBalance: Money
  }): Account {
    const name = input.name.trim()

    if (!name) {
      throw new DomainError('INVALID_ACCOUNT', 'Account name cannot be empty')
    }

    return {
      id: input.id,
      name,
      openingBalance: input.openingBalance,
      archived: false,
    }
  },

  archive(account: Account): Account {
    return { ...account, archived: true }
  },
}
