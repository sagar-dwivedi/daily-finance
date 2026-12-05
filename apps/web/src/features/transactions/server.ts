import { createServerFn } from '@tanstack/react-start'

import { ApiError, apiDelete, apiGet, apiPatch, apiPost } from '#/lib/api'
import { dayAfter, dayStart, todayInput } from '#/lib/dates'
import { noStore } from '#/lib/no-store'
import { paginate } from '#/lib/paginate'
import {
  kindOf,
  optionalDay,
  optionalKind,
  optionalText,
  pageNumber,
  record,
  requiredDay,
  requiredText,
  rupees,
} from '#/lib/validate'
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
  SendResult,
  TransactionDraft,
  TransactionSearch,
  TransactionsData,
} from './types'

const ID_MAX = 200
const PAGE_SIZE = 20
const DESCRIPTION_MAX = 500

/** Everything the server accepts for a new or edited transaction, checked first. */
function parseTransaction(input: unknown): NewTransaction {
  const data = record(input)
  const kind = kindOf(data.kind)
  return {
    id: optionalText(data.id, 'Id', ID_MAX) || undefined,
    kind,
    amount: rupees(data.amount, 'Amount'),
    date: requiredDay(data.date, 'Date'),
    description: optionalText(data.description, 'Description', DESCRIPTION_MAX),
    accountId: optionalText(data.accountId, 'Account', ID_MAX),
    categoryId: optionalText(data.categoryId, 'Category', ID_MAX),
    fromAccountId: optionalText(data.fromAccountId, 'From account', ID_MAX),
    toAccountId: optionalText(data.toAccountId, 'To account', ID_MAX),
  }
}

function parseId(input: unknown): string {
  return requiredText(record(input).id, 'Transaction', ID_MAX)
}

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
export const getTransactionsPage = createServerFn({ method: 'GET' })
  .validator((input: unknown): TransactionSearch => {
    const data = record(input)
    return {
      from: optionalDay(data.from, 'From'),
      to: optionalDay(data.to, 'To'),
      accountId: optionalText(data.accountId, 'Account', ID_MAX) || undefined,
      categoryId:
        optionalText(data.categoryId, 'Category', ID_MAX) || undefined,
      type: optionalKind(data.type),
      page: pageNumber(data.page),
    }
  })
  .handler(async ({ data }): Promise<TransactionsData> => {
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
    // The API has no paging, so slice here: only one page of rows is mapped
    // and sent to the browser.
    const matches = transactions.filter(
      (tx) => !data.type || tx.type === data.type,
    )
    const { items, page, pageCount } = paginate(
      matches,
      data.page ?? 1,
      PAGE_SIZE,
    )
    return {
      list: {
        rows: items.map((tx) =>
          toRow(tx, names.accountNames, names.categoryNames),
        ),
        total: matches.length,
        page,
        pageCount,
      },
      options: toFormOptions(todayInput(), names.accounts, names.categories),
    }
  })

export const getTransactionForEdit = createServerFn({ method: 'GET' })
  // Any id is passed through: a malformed or unknown one resolves to null, so
  // the route can show "not found" instead of a generic error.
  .validator((input: unknown) => {
    const id = record(input).id
    return { id: typeof id === 'string' ? id : '' }
  })
  .handler(async ({ data }): Promise<TransactionDraft | null> => {
    noStore()
    if (data.id === '') return null
    try {
      const tx = await apiGet<TransactionResponse>(
        `/transactions/${encodeURIComponent(data.id)}`,
      )
      return toDraft(tx)
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null
      throw error
    }
  })

/**
 * Records a new transaction. Answers with how it ended instead of throwing, so
 * a phone that is queueing entries can tell "try again later" from "no".
 */
export const createTransaction = createServerFn({ method: 'POST' })
  .validator((input: unknown): NewTransaction => parseTransaction(input))
  .handler(async ({ data }): Promise<SendResult> => {
    noStore()
    try {
      await apiPost<TransactionResponse>('/transactions', toCreateBody(data))
      return { status: 'done' }
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      return error.status >= 500
        ? { status: 'retry' }
        : { status: 'refused', message: error.message }
    }
  })

export const updateTransaction = createServerFn({ method: 'POST' })
  .validator((input: unknown): EditTransaction => {
    const fields = parseTransaction(input)
    return {
      id: parseId(input),
      kind: fields.kind,
      amount: fields.amount,
      date: fields.date,
      description: fields.description,
      categoryId: fields.categoryId,
    }
  })
  .handler(async ({ data }) => {
    noStore()
    const tx = await apiPatch<TransactionResponse>(
      `/transactions/${data.id}`,
      toEditBody(data),
    )
    return { id: tx.id }
  })

export const deleteTransaction = createServerFn({ method: 'POST' })
  .validator((input: unknown) => ({ id: parseId(input) }))
  .handler(async ({ data }) => {
    noStore()
    await apiDelete(`/transactions/${data.id}`)
    return { id: data.id }
  })
