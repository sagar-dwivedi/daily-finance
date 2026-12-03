import type { Money } from '../money/money'
import { DomainError } from '../shared/errors'

export type AccountId = string & { readonly __brand: 'AccountId' }

export const AccountId = {
  of(value: string): AccountId {
    const normalized = value.trim()

    if (!normalized) {
      throw new DomainError('INVALID_ACCOUNT', 'Account id cannot be empty')
    }

    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    return normalized as AccountId
  },
}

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

  unarchive(account: Account): Account {
    return { ...account, archived: false }
  },
}
