import { Link } from '@tanstack/react-router'
import { Button } from '@ui-sdk/react/button'
import { Separator } from '@ui-sdk/react/separator'

import { PageHeader } from '#/components/layout/PageHeader'
import { formatPaise } from '#/lib/format'

import type { DashboardData, DashboardTransaction } from './server'

export function DashboardView({ data }: Readonly<{ data: DashboardData }>) {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Overview"
        description="Your balances and what changed recently."
        actions={
          <Button data-variant="solid" render={<Link to="/transactions/new" />}>
            New transaction
          </Button>
        }
      />
      <section className="rounded-xl border border-line bg-surface p-6">
        <p className="text-sm text-subtle">Total balance</p>
        <p className="mt-1 text-4xl font-semibold tabular-nums">
          {formatPaise(data.totalBalance)}
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-medium text-subtle">Accounts</h2>
        {data.accounts.length === 0 ? (
          <p className="text-subtle">No accounts yet.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {data.accounts.map((account) => (
              <li
                key={account.id}
                className="rounded-xl border border-line bg-surface p-5"
              >
                <p className="text-sm text-subtle">{account.name}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">
                  {formatPaise(account.balance)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Separator />
      <section>
        <h2 className="mb-3 text-sm font-medium text-subtle">
          Recent transactions
        </h2>
        {data.recent.length === 0 ? (
          <p className="text-subtle">No transactions yet.</p>
        ) : (
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
            {data.recent.map((tx) => (
              <TransactionRow key={tx.id} tx={tx} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function TransactionRow({ tx }: Readonly<{ tx: DashboardTransaction }>) {
  const sign = tx.kind === 'expense' ? '−' : tx.kind === 'income' ? '+' : ''
  const tone =
    tx.kind === 'income'
      ? 'text-income'
      : tx.kind === 'expense'
        ? 'text-expense'
        : 'text-ink'
  return (
    <li className="flex items-center justify-between gap-4 px-5 py-4">
      <div>
        <p className="font-medium">{tx.title}</p>
        <p className="text-sm text-subtle">
          {tx.date} · {tx.accounts}
        </p>
      </div>
      <p className={`font-medium tabular-nums ${tone}`}>
        {sign}
        {formatPaise(tx.amount)}
      </p>
    </li>
  )
}
