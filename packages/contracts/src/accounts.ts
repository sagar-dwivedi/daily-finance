import { t, type UnwrapSchema } from 'elysia'

import { Paise } from './common'

export const CreateAccountBody = t.Object({
  name: t.String({ minLength: 1, maxLength: 100 }),
  openingBalance: Paise,
})

export const AccountResponse = t.Object({
  id: t.String(),
  name: t.String(),
  openingBalance: Paise,
  archived: t.Boolean(),
})

export const AccountListResponse = t.Array(AccountResponse)

export type AccountResponse = UnwrapSchema<typeof AccountResponse>

export const AccountBalanceResponse = t.Object({
  accountId: t.String(),
  balance: Paise,
})

export type AccountBalanceResponse = UnwrapSchema<typeof AccountBalanceResponse>
