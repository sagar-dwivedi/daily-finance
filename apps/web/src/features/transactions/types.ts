// Browser-safe shapes shared by server functions and components.

export type TxKind = 'income' | 'expense' | 'transfer'

export type TransactionFilters = {
  from?: string
  to?: string
  accountId?: string
  categoryId?: string
  type?: TxKind
}

export type TransactionRow = {
  id: string
  kind: TxKind
  title: string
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

/** What the form submits for a new transaction. Amount is rupees as typed. */
export type NewTransaction = {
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
