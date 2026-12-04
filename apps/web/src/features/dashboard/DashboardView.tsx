import { Link } from '@tanstack/react-router'
import { Button } from '@ui-sdk/react/button'

import { PageHeader } from '#/components/layout/PageHeader'
import { Avatar } from '#/components/ui/Avatar'
import { EmptyState } from '#/components/ui/EmptyState'
import { Panel } from '#/components/ui/Panel'
import { TransactionLine } from '#/components/ui/TransactionLine'
import { formatPaise } from '#/lib/format'

import type { DashboardData } from './server'

const LINK = 'text-sm text-subtle transition-colors hover:text-ink'

export function DashboardView({ data }: Readonly<{ data: DashboardData }>) {
  const count = data.accounts.length
  const { month } = data
  const net = month.income - month.expense
  // How much of this month's income has gone out; a bar that caps at full.
  const spentShare =
    month.income > 0 ? Math.min(100, (month.expense / month.income) * 100) : 0

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description="Your balances and what changed recently."
        actions={
          <Button data-variant="solid" render={<Link to="/transactions/new" />}>
            New transaction
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="flex flex-col justify-between panel p-6 lg:col-span-2">
          <p className="section-label">Total balance</p>
          <div>
            <p className="mt-6 text-5xl font-semibold tracking-tight tabular-nums">
              {formatPaise(data.totalBalance)}
            </p>
            <p className="mt-2 text-sm text-subtle">
              Across {count} {count === 1 ? 'account' : 'accounts'}
            </p>
          </div>
        </section>

        <Panel title={month.label}>
          <dl className="divide-y divide-line text-sm">
            <Stat
              label="Income"
              value={`+${formatPaise(month.income)}`}
              tone="text-income"
            />
            <Stat label="Spent" value={`−${formatPaise(month.expense)}`} />
            <Stat
              label="Net"
              value={`${net < 0 ? '−' : ''}${formatPaise(Math.abs(net))}`}
              tone={net > 0 ? 'text-income' : undefined}
            />
          </dl>
          {month.income > 0 ? (
            <div className="space-y-2 border-t border-line px-5 py-4">
              <div className="flex justify-between text-xs text-subtle">
                <span>Spent of income</span>
                <span className="tabular-nums">{Math.round(spentShare)}%</span>
              </div>
              {/* Decorative: the percentage above already states the value. */}
              <div
                aria-hidden="true"
                className="h-1.5 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-brand"
                  style={{ width: `${spentShare}%` }}
                />
              </div>
            </div>
          ) : null}
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Panel
            title="Recent transactions"
            action={
              <Link to="/transactions" className={LINK}>
                View all
              </Link>
            }
          >
            {data.recent.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  action={
                    <Button render={<Link to="/transactions/new" />}>
                      Record a transaction
                    </Button>
                  }
                >
                  No transactions yet.
                </EmptyState>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {data.recent.map((tx) => (
                  <li key={tx.id}>
                    <Link
                      to="/transactions/$id"
                      params={{ id: tx.id }}
                      className="block transition-colors hover:bg-muted/60"
                    >
                      <TransactionLine
                        title={tx.title}
                        meta={`${tx.date} · ${tx.accounts}`}
                        kind={tx.kind}
                        amount={tx.amount}
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <Panel
          title="Accounts"
          action={
            <Link to="/accounts" className={LINK}>
              Manage
            </Link>
          }
        >
          {count === 0 ? (
            <div className="p-5">
              <EmptyState
                action={
                  <Button render={<Link to="/accounts" />}>
                    Add an account
                  </Button>
                }
              >
                No accounts yet.
              </EmptyState>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {data.accounts.map((account) => (
                <li key={account.id}>
                  <Link
                    to="/transactions"
                    search={{ accountId: account.id }}
                    className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-muted/60"
                  >
                    <Avatar name={account.name} />
                    <p className="min-w-0 flex-1 truncate text-sm font-medium">
                      {account.name}
                    </p>
                    <p className="shrink-0 text-sm font-medium tabular-nums">
                      {formatPaise(account.balance)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  )
}

function Stat({
  label,
  value,
  tone,
}: Readonly<{ label: string; value: string; tone?: string }>) {
  return (
    <div className="flex items-center justify-between px-5 py-3.5">
      <dt className="text-subtle">{label}</dt>
      <dd className={`font-medium tabular-nums ${tone ?? ''}`}>{value}</dd>
    </div>
  )
}
