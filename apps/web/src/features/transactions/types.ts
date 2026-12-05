// Browser-safe shapes shared by server functions and components.

export type TxKind = 'income' | 'expense' | 'transfer'

export type TransactionFilters = {
  from?: string
  to?: string
  accountId?: string
  categoryId?: string
  type?: TxKind
}

/** The list's URL search: the filters plus a page number (page 1 is left out). */
export type TransactionSearch = TransactionFilters & { page?: number }

/** One page of the filtered list; `total` counts every match, not just this page. */
export type TransactionPage = {
  rows: TransactionRow[]
  total: number
  page: number
  pageCount: number
}

/** Everything the transactions screen loads in one round trip. */
export type TransactionsData = { list: TransactionPage; options: FormOptions }

export type TransactionRow = {
  id: string
  kind: TxKind
  title: string
  /** ISO day, e.g. 2026-12-04, for grouping. */
  day: string
  date: string
  accounts: string
  category: string | null
  amount: number
}

export type FormAccount = { id: string; name: string; archived: boolean }

export type FormCategory = {
  id: string
  name: string
  type: 'income' | 'expense'
  archived: boolean
}

export type FormOptions = {
  today: string
  accounts: FormAccount[]
  categories: FormCategory[]
}

/**
 * How an entry sent to the laptop ended. "retry" means the laptop or its
 * service was unavailable, so the same entry may be sent again later; "refused"
 * means it was understood and rejected, so sending it again won't help.
 */
export type SendResult =
  | { status: 'done' }
  | { status: 'retry' }
  | { status: 'refused'; message: string }

/** What the form submits for a new transaction. Amount is rupees as typed. */
export type NewTransaction = {
  /** Made by the client for a new entry, so a retry records it once. */
  id?: string
  kind: TxKind
  amount: string
  date: string
  description: string
  accountId: string
  categoryId: string
  fromAccountId: string
  toAccountId: string
}

/** The stored transaction as the edit form shows it. */
export type TransactionDraft = NewTransaction & {
  id: string
  deleted: boolean
}

/** What the edit form submits. The kind is fixed once recorded. */
export type EditTransaction = {
  id: string
  kind: TxKind
  amount: string
  date: string
  description: string
  categoryId: string
}
