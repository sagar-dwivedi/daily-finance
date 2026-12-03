import { createServerFn } from '@tanstack/react-start'

import { apiGet, apiPost } from '#/lib/api'
import { parseSignedRupees } from '#/lib/money'
import { noStore } from '#/lib/no-store'
import type {
  AccountBalanceResponse,
  AccountResponse,
} from '@daily-finance/contracts'

export type AccountRow = {
  id: string
  name: string
  archived: boolean
  balance: number
}

/** Every account, active first, each with its current balance in paise. */
export const listAccounts = createServerFn({ method: 'GET' }).handler(
  async (): Promise<AccountRow[]> => {
    noStore()
    const accounts = await apiGet<AccountResponse[]>('/accounts')
    const balances = await Promise.all(
      accounts.map(async (account) => {
        const { balance } = await apiGet<AccountBalanceResponse>(
          `/accounts/${account.id}/balance`,
        )
        return [account.id, balance] as const
      }),
    )
    const balanceById = new Map(balances)
    return accounts
      .map((account) => ({
        id: account.id,
        name: account.name,
        archived: account.archived,
        balance: balanceById.get(account.id) ?? 0,
      }))
      .toSorted(
        (a, b) =>
          Number(a.archived) - Number(b.archived) ||
          a.name.localeCompare(b.name),
      )
  },
)

export const createAccount = createServerFn({ method: 'POST' })
  .validator((input: { name: string; openingBalance: string }) => input)
  .handler(async ({ data }) => {
    noStore()
    const account = await apiPost<AccountResponse>('/accounts', {
      name: data.name.trim(),
      openingBalance: data.openingBalance.trim()
        ? parseSignedRupees(data.openingBalance)
        : 0,
    })
    return { id: account.id }
  })

export const archiveAccount = createServerFn({ method: 'POST' })
  .validator((input: { id: string }) => input)
  .handler(async ({ data }) => {
    noStore()
    await apiPost<AccountResponse>(`/accounts/${data.id}/archive`, {})
    return { id: data.id }
  })

export const unarchiveAccount = createServerFn({ method: 'POST' })
  .validator((input: { id: string }) => input)
  .handler(async ({ data }) => {
    noStore()
    await apiPost<AccountResponse>(`/accounts/${data.id}/unarchive`, {})
    return { id: data.id }
  })
