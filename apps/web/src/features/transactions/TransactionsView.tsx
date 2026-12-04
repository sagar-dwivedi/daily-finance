import { Link, useNavigate } from '@tanstack/react-router'
import { Button } from '@ui-sdk/react/button'
import {
  Pagination,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
} from '@ui-sdk/react/pagination'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/react/segmented-control'

import { PageHeader } from '#/components/layout/PageHeader'
import { EmptyState } from '#/components/ui/EmptyState'
import { TransactionLine } from '#/components/ui/TransactionLine'
import { shiftDay } from '#/lib/day'
import { formatPaise } from '#/lib/format'

import { ALL, FilterFields, FilterSheet } from './FilterControls'
import type {
  FormOptions,
  TransactionFilters,
  TransactionPage,
  TransactionRow,
  TxKind,
} from './types'

const KINDS: readonly TxKind[] = ['income', 'expense', 'transfer']

const TYPE_TABS: { value: string; label: string }[] = [
  { value: ALL, label: 'All' },
  { value: 'income', label: 'Income' },
  { value: 'expense', label: 'Expense' },
  { value: 'transfer', label: 'Transfers' },
]

export function TransactionsView({
  list,
  options,
  filters,
}: Readonly<{
  list: TransactionPage
  options: FormOptions
  filters: TransactionFilters
}>) {
  const navigate = useNavigate({ from: '/transactions/' })

  // Every change replaces the URL search, so filters and the page are
  // shareable, Back returns to the same page, and the loader reruns. A new
  // filter leaves `page` out, which starts again from the first page.
  function update(patch: Partial<TransactionFilters>) {
    void navigate({ search: { ...filters, ...patch } })
  }

  const active = Object.values(filters).some((value) => value)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transactions"
        description={`${list.total} ${list.total === 1 ? 'transaction' : 'transactions'}`}
      />

      <SegmentedControl
        aria-label="Transaction type"
        value={filters.type ?? ALL}
        onValueChange={(value) => update({ type: asKind(value) })}
        className="max-sm:w-full"
      >
        <SegmentedControlIndicator />
        {TYPE_TABS.map((tab) => (
          <SegmentedControlItem
            key={tab.value}
            value={tab.value}
            className="max-sm:flex-1"
          >
            {tab.label}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>

      <div className="grid gap-4 panel p-4 max-md:hidden sm:grid-cols-2 lg:grid-cols-4">
        <FilterFields filters={filters} options={options} update={update} />
      </div>
      <div className="flex gap-2 md:hidden">
        <FilterSheet
          filters={filters}
          options={options}
          update={update}
          total={list.total}
        />
        {active ? (
          <Button
            className="h-11 shrink-0"
            onClick={() => void navigate({ search: {} })}
          >
            Clear
          </Button>
        ) : null}
      </div>

      {active ? (
        <div className="flex justify-end max-md:hidden">
          <Button onClick={() => void navigate({ search: {} })}>
            Clear filters
          </Button>
        </div>
      ) : null}

      {list.total === 0 ? (
        <EmptyState
          action={
            active ? undefined : (
              <Button render={<Link to="/transactions/new" />}>
                Record a transaction
              </Button>
            )
          }
        >
          {active
            ? 'No transactions match these filters.'
            : 'No transactions yet.'}
        </EmptyState>
      ) : (
        <div className="space-y-4">
          {groupByDate(list.rows).map((group) => (
            <section key={group.day} className="overflow-hidden panel">
              <h2 className="flex items-baseline justify-between border-b border-line bg-muted/40 px-4 py-2 section-label sm:px-5">
                <span>{dayLabel(group, options.today)}</span>
                <span className="normal-case tabular-nums">
                  {formatNet(group.net)}
                </span>
              </h2>
              <ul className="divide-y divide-line">
                {group.rows.map((row) => (
                  <li key={row.id}>
                    <Link
                      to="/transactions/$id"
                      params={{ id: row.id }}
                      className="block no-underline transition-colors hover:bg-muted/60 active:bg-muted"
                    >
                      <TransactionLine
                        title={row.title}
                        meta={row.accounts}
                        account={row.accounts}
                        tag={row.category}
                        kind={row.kind}
                        amount={row.amount}
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {list.pageCount > 1 ? (
        <Pagination
          aria-label="Transaction pages"
          page={list.page}
          pageCount={list.pageCount}
          onPageChange={(next) =>
            void navigate({
              search: { ...filters, page: next > 1 ? next : undefined },
            })
          }
        >
          <PaginationList>
            {({ items }) => (
              <>
                <PaginationItem>
                  <PaginationPrevious data-variant="ghost">
                    Previous
                  </PaginationPrevious>
                </PaginationItem>
                <PaginationItem className="sm:hidden">
                  <span className="px-2 text-sm text-subtle tabular-nums">
                    {list.page} of {list.pageCount}
                  </span>
                </PaginationItem>
                {items.map((item) => (
                  <PaginationItem key={item} className="max-sm:hidden">
                    {typeof item === 'number' ? (
                      <PaginationLink data-variant="ghost" page={item} />
                    ) : (
                      <PaginationEllipsis>…</PaginationEllipsis>
                    )}
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext data-variant="ghost">Next</PaginationNext>
                </PaginationItem>
              </>
            )}
          </PaginationList>
        </Pagination>
      ) : null}
    </div>
  )
}

/** Maps a Select or Tab value back to a transaction type; "all" and unknown values mean no filter. */
function asKind(value: string | null): TxKind | undefined {
  return KINDS.find((kind) => kind === value)
}

type DayGroup = {
  day: string
  date: string
  rows: TransactionRow[]
  net: number
}

/** Splits rows (already newest first) into runs that share a day, with the day's net. */
function groupByDate(rows: TransactionRow[]) {
  const groups: DayGroup[] = []
  for (const row of rows) {
    let group = groups.at(-1)
    if (group?.day !== row.day) {
      group = { day: row.day, date: row.date, rows: [], net: 0 }
      groups.push(group)
    }
    group.rows.push(row)
    if (row.kind === 'income') group.net += row.amount
    else if (row.kind === 'expense') group.net -= row.amount
  }
  return groups
}

function dayLabel(group: DayGroup, today: string) {
  if (group.day === today) return 'Today'
  if (group.day === shiftDay(today, -1)) return 'Yesterday'
  return group.date
}

/** A day with only transfers nets to nothing, so it shows no total. */
function formatNet(net: number) {
  if (net === 0) return ''
  return `${net > 0 ? '+' : '−'}${formatPaise(Math.abs(net))}`
}
