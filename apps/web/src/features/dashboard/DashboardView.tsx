import { Link, useNavigate } from '@tanstack/react-router'
import { Button } from '@ui-sdk/react/button'
import {
  Meter,
  MeterIndicator,
  MeterLabel,
  MeterTrack,
  MeterValue,
} from '@ui-sdk/react/meter'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/react/segmented-control'

import { PageHeader } from '#/components/layout/PageHeader'
import { Avatar } from '#/components/ui/Avatar'
import { EmptyState } from '#/components/ui/EmptyState'
import { Panel } from '#/components/ui/Panel'
import { TransactionLine } from '#/components/ui/TransactionLine'
import { formatPaise } from '#/lib/format'

import type { DashboardData, DashboardPeriod } from './server'

const LINK = 'text-sm text-subtle no-underline transition-colors hover:text-ink'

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
      />

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <section className="flex flex-col justify-between panel p-5 sm:p-6 lg:col-span-2">
          <p className="section-label">Total balance</p>
          <div>
            <p className="mt-4 text-4xl font-semibold tracking-tight tabular-nums sm:mt-6 sm:text-5xl">
              {formatPaise(data.totalBalance)}
            </p>
            <p className="mt-2 text-sm text-subtle">
              Across {count} {count === 1 ? 'account' : 'accounts'}
            </p>
            <p className="mt-5 mb-2 section-label sm:mt-6">Quick add</p>
            <div className="grid grid-cols-3 gap-2 sm:max-w-md">
              <Button
                className="h-11 w-full sm:h-auto"
                render={
                  <Link to="/transactions/new" search={{ type: 'income' }} />
                }
              >
                Income
              </Button>
              <Button
                className="h-11 w-full sm:h-auto"
                render={
                  <Link to="/transactions/new" search={{ type: 'expense' }} />
                }
              >
                Expense
              </Button>
              <Button
                className="h-11 w-full sm:h-auto"
                render={
                  <Link to="/transactions/new" search={{ type: 'transfer' }} />
                }
              >
                Transfer
              </Button>
            </div>
          </div>
        </section>

        <Panel
          title={month.label}
          action={<PeriodSwitch period={data.period} />}
        >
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
              tone={netTone(net)}
            />
          </dl>
          {month.income > 0 ? (
            <div className="border-t border-line px-4 py-4 sm:px-5">
              <Meter value={Math.round(spentShare)}>
                <MeterLabel>Spent of income</MeterLabel>
                <MeterValue />
                <MeterTrack>
                  <MeterIndicator />
                </MeterTrack>
              </Meter>
            </div>
          ) : null}
        </Panel>
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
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
                      className="block no-underline transition-colors hover:bg-muted/60 active:bg-muted"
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
                    className="flex items-center gap-3 px-4 py-3 no-underline transition-colors hover:bg-muted/60 active:bg-muted sm:px-5 sm:py-3.5"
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
    <div className="flex items-center justify-between px-4 py-3 sm:px-5 sm:py-3.5">
      <dt className="text-subtle">{label}</dt>
      <dd className={`font-medium tabular-nums ${tone ?? ''}`}>{value}</dd>
    </div>
  )
}

function netTone(net: number): string | undefined {
  if (net > 0) return 'text-income'
  if (net < 0) return 'text-expense'
  return undefined
}

/** This month or last, kept in the URL so it survives a reload and Back. */
function PeriodSwitch({ period }: Readonly<{ period: DashboardPeriod }>) {
  const navigate = useNavigate({ from: '/' })
  return (
    <SegmentedControl
      aria-label="Month"
      value={period}
      onValueChange={(value) => {
        if (value === 'this' || value === 'last') {
          void navigate({
            search: { period: value === 'last' ? 'last' : undefined },
          })
        }
      }}
    >
      <SegmentedControlIndicator />
      <SegmentedControlItem value="this">This month</SegmentedControlItem>
      <SegmentedControlItem value="last">Last month</SegmentedControlItem>
    </SegmentedControl>
  )
}
