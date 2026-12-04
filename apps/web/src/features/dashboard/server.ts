import { createServerFn } from '@tanstack/react-start'

import { apiGet } from '#/lib/api'
import { formatDate, isOnOrAfter, monthStart } from '#/lib/dates'
import { noStore } from '#/lib/no-store'
import type {
  AccountBalanceResponse,
  AccountResponse,
  TransactionResponse,
} from '@daily-finance/contracts'

export type DashboardAccount = { id: string; name: string; balance: number }

export type DashboardTransaction = {
  id: string
  kind: 'income' | 'expense' | 'transfer'
  title: string
  date: string
  accounts: string
  amount: number
}

export type DashboardMonth = { label: string; income: number; expense: number }

export type DashboardData = {
  accounts: DashboardAccount[]
  totalBalance: number
  /** Income and spending so far this month; transfers move money, so they don't count. */
  month: DashboardMonth
  recent: DashboardTransaction[]
}

const RECENT_LIMIT = 8

function describe(
  tx: TransactionResponse,
  names: Map<string, string>,
): Pick<DashboardTransaction, 'title' | 'accounts'> {
  const name = (id: string | null) =>
    id === null ? '—' : (names.get(id) ?? 'Unknown account')
  if (tx.type === 'transfer') {
    return {
      title: tx.description ?? 'Transfer',
      accounts: `${name(tx.fromAccountId)} → ${name(tx.toAccountId)}`,
    }
  }
  return {
    title: tx.description ?? (tx.type === 'income' ? 'Income' : 'Expense'),
    accounts: name(tx.accountId),
  }
}

export const getDashboard = createServerFn({ method: 'GET' }).handler(
  async (): Promise<DashboardData> => {
    noStore()
    const all = await apiGet<AccountResponse[]>('/accounts')
    const active = all.filter((account) => !account.archived)
    const names = new Map(all.map((a) => [a.id, a.name] as const))

    const [balances, transactions] = await Promise.all([
      Promise.all(
        active.map(async (account) => {
          const { balance } = await apiGet<AccountBalanceResponse>(
            `/accounts/${account.id}/balance`,
          )
          return [account.id, balance] as const
        }),
      ),
      apiGet<TransactionResponse[]>('/transactions'),
    ])

    const balanceById = new Map(balances)
    const accounts = active.map((account) => ({
      id: account.id,
      name: account.name,
      balance: balanceById.get(account.id) ?? 0,
    }))

    const recent = transactions.slice(0, RECENT_LIMIT).map((tx) => ({
      id: tx.id,
      kind: tx.type,
      date: formatDate(tx.occurredAt),
      amount: tx.amount,
      ...describe(tx, names),
    }))

    const { start, label } = monthStart()
    const month: DashboardMonth = { label, income: 0, expense: 0 }
    for (const tx of transactions) {
      if (!isOnOrAfter(tx.occurredAt, start)) continue
      if (tx.type === 'income') month.income += tx.amount
      else if (tx.type === 'expense') month.expense += tx.amount
    }

    return {
      accounts,
      totalBalance: accounts.reduce((sum, a) => sum + a.balance, 0),
      month,
      recent,
    }
  },
)
