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
import { Tabs, TabsList, TabsTab } from '@ui-sdk/react/tabs'

import { PageHeader } from '#/components/layout/PageHeader'
import { EmptyState } from '#/components/ui/EmptyState'
import { TransactionLine } from '#/components/ui/TransactionLine'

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

      <Tabs
        value={filters.type ?? ALL}
        onValueChange={(value) => update({ type: asKind(value) })}
      >
        <TabsList aria-label="Transaction type">
          {TYPE_TABS.map((tab) => (
            <TabsTab key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTab>
          ))}
        </TabsList>
      </Tabs>

      <div className="grid gap-4 panel p-4 max-md:hidden sm:grid-cols-2 lg:grid-cols-4">
        <FilterFields filters={filters} options={options} update={update} />
      </div>
      <div className="md:hidden">
        <FilterSheet
          filters={filters}
          options={options}
          update={update}
          total={list.total}
        />
      </div>

      {active ? (
        <div className="flex justify-end">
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
            <section key={group.date} className="overflow-hidden panel">
              <h2 className="border-b border-line bg-muted/40 px-5 py-2 section-label">
                {group.date}
              </h2>
              <ul className="divide-y divide-line">
                {group.rows.map((row) => (
                  <li key={row.id}>
                    <Link
                      to="/transactions/$id"
                      params={{ id: row.id }}
                      className="block no-underline transition-colors hover:bg-muted/60"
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
                {items.map((item) => (
                  <PaginationItem key={item}>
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

/** Splits rows (already newest first) into runs that share a date. */
function groupByDate(rows: TransactionRow[]) {
  const groups: { date: string; rows: TransactionRow[] }[] = []
  for (const row of rows) {
    const last = groups.at(-1)
    if (last?.date === row.date) last.rows.push(row)
    else groups.push({ date: row.date, rows: [row] })
  }
  return groups
}
