import { createServerFn } from '@tanstack/react-start'

import { apiDelete, apiGet, apiPatch, apiPost } from '#/lib/api'
import { dayAfter, dayStart, todayInput } from '#/lib/dates'
import { noStore } from '#/lib/no-store'
import type {
  AccountResponse,
  CategoryResponse,
  TransactionResponse,
} from '@daily-finance/contracts'

import {
  toCreateBody,
  toDraft,
  toEditBody,
  toFormOptions,
  toRow,
} from './mapping'
import type {
  EditTransaction,
  FormOptions,
  NewTransaction,
  TransactionDraft,
  TransactionFilters,
  TransactionRow,
} from './types'

async function loadNames() {
  const [accounts, categories] = await Promise.all([
    apiGet<AccountResponse[]>('/accounts'),
    apiGet<CategoryResponse[]>('/categories?includeArchived=true'),
  ])
  return {
    accounts,
    categories,
    accountNames: new Map(accounts.map((a) => [a.id, a.name] as const)),
    categoryNames: new Map(categories.map((c) => [c.id, c.name] as const)),
  }
}

/** Options for the form and the filters: accounts and categories, archived included. */
export const getFormOptions = createServerFn({ method: 'GET' }).handler(
  async (): Promise<FormOptions> => {
    noStore()
    const { accounts, categories } = await loadNames()
    return toFormOptions(todayInput(), accounts, categories)
  },
)

/** Transactions matching the filters, newest first. `to` is inclusive. */
export const listTransactions = createServerFn({ method: 'GET' })
  .validator((filters: TransactionFilters) => filters)
  .handler(async ({ data }): Promise<TransactionRow[]> => {
    noStore()
    const params = new URLSearchParams()
    if (data.from) params.set('from', dayStart(data.from))
    if (data.to) params.set('to', dayAfter(data.to))
    if (data.accountId) params.set('accountId', data.accountId)
    if (data.categoryId) params.set('categoryId', data.categoryId)
    const query = params.size > 0 ? `?${params.toString()}` : ''

    const [transactions, names] = await Promise.all([
      apiGet<TransactionResponse[]>(`/transactions${query}`),
      loadNames(),
    ])
    return transactions
      .filter((tx) => !data.type || tx.type === data.type)
      .map((tx) => toRow(tx, names.accountNames, names.categoryNames))
  })

export const getTransactionForEdit = createServerFn({ method: 'GET' })
  .validator((input: { id: string }) => input)
  .handler(async ({ data }): Promise<TransactionDraft> => {
    noStore()
    const tx = await apiGet<TransactionResponse>(`/transactions/${data.id}`)
    return toDraft(tx)
  })

export const createTransaction = createServerFn({ method: 'POST' })
  .validator((input: NewTransaction) => input)
  .handler(async ({ data }) => {
    noStore()
    const tx = await apiPost<TransactionResponse>(
      '/transactions',
      toCreateBody(data),
    )
    return { id: tx.id }
  })

export const updateTransaction = createServerFn({ method: 'POST' })
  .validator((input: EditTransaction) => input)
  .handler(async ({ data }) => {
    noStore()
    const tx = await apiPatch<TransactionResponse>(
      `/transactions/${data.id}`,
      toEditBody(data),
    )
    return { id: tx.id }
  })

export const deleteTransaction = createServerFn({ method: 'POST' })
  .validator((input: { id: string }) => input)
  .handler(async ({ data }) => {
    noStore()
    await apiDelete(`/transactions/${data.id}`)
    return { id: data.id }
  })
