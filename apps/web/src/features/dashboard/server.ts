import { createServerFn } from '@tanstack/react-start'

import { apiGet } from '#/lib/api'
import { formatDate, monthRange } from '#/lib/dates'
import { noStore } from '#/lib/no-store'
import { record } from '#/lib/validate'
import type {
  AccountBalanceResponse,
  AccountResponse,
  TransactionResponse,
} from '@daily-finance/contracts'

import { monthTotals } from './summary'

type DashboardAccount = { id: string; name: string; balance: number }

type DashboardTransaction = {
  id: string
  kind: 'income' | 'expense' | 'transfer'
  title: string
  date: string
  accounts: string
  amount: number
}

type DashboardMonth = { label: string; income: number; expense: number }

export type DashboardPeriod = 'this' | 'last'

export type DashboardData = {
  period: DashboardPeriod
  accounts: DashboardAccount[]
  totalBalance: number
  /** Income and spending so far this month; transfers move money, so they don't count. */
  month: DashboardMonth
  recent: DashboardTransaction[]
}

const RECENT_LIMIT = 8

/** Transactions from an instant, and before another if given. */
function rowsIn(from: string, to?: string) {
  return apiGet<TransactionResponse[]>(
    `/transactions?from=${encodeURIComponent(from)}${
      to ? `&to=${encodeURIComponent(to)}` : ''
    }`,
  )
}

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

export const getDashboard = createServerFn({ method: 'GET' })
  .validator((input: unknown): { period: DashboardPeriod } => ({
    period: record(input).period === 'last' ? 'last' : 'this',
  }))
  .handler(async ({ data }): Promise<DashboardData> => {
    noStore()
    const all = await apiGet<AccountResponse[]>('/accounts')
    const active = all.filter((account) => !account.archived)
    const names = new Map(all.map((a) => [a.id, a.name] as const))

    const thisMonth = monthRange()
    const { start, end, label } =
      data.period === 'last' ? monthRange(-1) : thisMonth
    const [balances, thisMonthRows, lastMonthRows] = await Promise.all([
      Promise.all(
        active.map(async (account) => {
          const { balance } = await apiGet<AccountBalanceResponse>(
            `/accounts/${account.id}/balance`,
          )
          return [account.id, balance] as const
        }),
      ),
      rowsIn(thisMonth.start),
      data.period === 'last' ? rowsIn(start, end) : undefined,
    ])
    const monthRows = lastMonthRows ?? thisMonthRows
    // "Recent" is always the latest activity. Early in a month there may be too
    // few rows to fill it; only then look further back.
    const latest =
      thisMonthRows.length >= RECENT_LIMIT
        ? thisMonthRows
        : await apiGet<TransactionResponse[]>('/transactions')

    const balanceById = new Map(balances)
    const accounts = active.map((account) => ({
      id: account.id,
      name: account.name,
      balance: balanceById.get(account.id) ?? 0,
    }))

    const recent = latest.slice(0, RECENT_LIMIT).map((tx) => ({
      id: tx.id,
      kind: tx.type,
      date: formatDate(tx.occurredAt),
      amount: tx.amount,
      ...describe(tx, names),
    }))

    const month: DashboardMonth = { label, ...monthTotals(monthRows) }

    return {
      period: data.period,
      accounts,
      totalBalance: accounts.reduce((sum, a) => sum + a.balance, 0),
      month,
      recent,
    }
  })
