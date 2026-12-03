import { formatPaise } from '#/lib/format'

import type { DashboardData, DashboardTransaction } from './server'

export function DashboardView({ data }: Readonly<{ data: DashboardData }>) {
  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-slate-900 p-6 text-white">
        <p className="text-sm text-slate-300">Total balance</p>
        <p className="mt-1 text-4xl font-semibold tabular-nums">
          {formatPaise(data.totalBalance)}
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-medium text-slate-500">Accounts</h2>
        {data.accounts.length === 0 ? (
          <p className="text-slate-500">No accounts yet.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {data.accounts.map((account) => (
              <li
                key={account.id}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <p className="text-sm text-slate-500">{account.name}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">
                  {formatPaise(account.balance)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-medium text-slate-500">
          Recent transactions
        </h2>
        {data.recent.length === 0 ? (
          <p className="text-slate-500">No transactions yet.</p>
        ) : (
          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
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
      ? 'text-emerald-600'
      : tx.kind === 'expense'
        ? 'text-rose-600'
        : 'text-slate-700'
  return (
    <li className="flex items-center justify-between gap-4 px-5 py-4">
      <div>
        <p className="font-medium">{tx.title}</p>
        <p className="text-sm text-slate-500">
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
