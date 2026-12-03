import { Link, useNavigate } from '@tanstack/react-router'
import { Button } from '@ui-sdk/react/button'
import { DateInput } from '@ui-sdk/react/date-input'
import { Field, FieldLabel } from '@ui-sdk/react/field'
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@ui-sdk/react/select'
import { Tabs, TabsList, TabsTab } from '@ui-sdk/react/tabs'
import { useState } from 'react'

import { PageHeader } from '#/components/layout/PageHeader'
import { formatPaise } from '#/lib/format'

import type {
  FormOptions,
  TransactionFilters,
  TransactionRow,
  TxKind,
} from './types'

/** Stands in for "no filter" in a Select, since an empty value isn't an option. */
const ALL = 'all'
const PAGE_SIZE = 20

const KINDS: readonly TxKind[] = ['income', 'expense', 'transfer']

const TYPE_TABS: { value: string; label: string }[] = [
  { value: ALL, label: 'All' },
  { value: 'income', label: 'Income' },
  { value: 'expense', label: 'Expense' },
  { value: 'transfer', label: 'Transfers' },
]

export function TransactionsView({
  rows,
  options,
  filters,
}: Readonly<{
  rows: TransactionRow[]
  options: FormOptions
  filters: TransactionFilters
}>) {
  const navigate = useNavigate({ from: '/transactions/' })
  const [page, setPage] = useState(1)
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const current = Math.min(page, pageCount)
  const visible = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  // Every change replaces the URL search, so filters are shareable and the
  // loader reruns. A new filter also starts again from the first page.
  function update(patch: Partial<TransactionFilters>) {
    setPage(1)
    void navigate({ search: { ...filters, ...patch } })
  }

  const active = Object.values(filters).some((value) => value)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transactions"
        description={`${rows.length} ${rows.length === 1 ? 'transaction' : 'transactions'}`}
        actions={
          <Button data-variant="solid" render={<Link to="/transactions/new" />}>
            New transaction
          </Button>
        }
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

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field name="from">
          <FieldLabel>From</FieldLabel>
          <DateInput
            value={filters.from ?? null}
            onValueChange={(value) => update({ from: value ?? undefined })}
          />
        </Field>
        <Field name="to">
          <FieldLabel>To</FieldLabel>
          <DateInput
            value={filters.to ?? null}
            onValueChange={(value) => update({ to: value ?? undefined })}
          />
        </Field>
        <Field name="account">
          <FieldLabel>Account</FieldLabel>
          <Select
            value={filters.accountId ?? ALL}
            onValueChange={(value) =>
              update({ accountId: value && value !== ALL ? value : undefined })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All accounts</SelectItem>
              {options.accounts.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.name}
                  {a.archived ? ' (archived)' : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field name="category">
          <FieldLabel>Category</FieldLabel>
          <Select
            value={filters.categoryId ?? ALL}
            onValueChange={(value) =>
              update({ categoryId: value && value !== ALL ? value : undefined })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All categories</SelectItem>
              {options.categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                  {c.archived ? ' (archived)' : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      {active ? (
        <div>
          <Button onClick={() => void navigate({ search: {} })}>
            Clear filters
          </Button>
        </div>
      ) : null}

      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-8 text-center text-subtle">
          No transactions match these filters.
        </p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {visible.map((row) => (
            <li key={row.id}>
              <Link
                to="/transactions/$id"
                params={{ id: row.id }}
                className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-muted"
              >
                <div>
                  <p className="font-medium">{row.title}</p>
                  <p className="text-sm text-subtle">
                    {row.date} · {row.accounts}
                    {row.category ? ` · ${row.category}` : ''}
                  </p>
                </div>
                <p
                  className={`font-medium tabular-nums ${
                    row.kind === 'income'
                      ? 'text-income'
                      : row.kind === 'expense'
                        ? 'text-expense'
                        : 'text-ink'
                  }`}
                >
                  {row.kind === 'expense'
                    ? '−'
                    : row.kind === 'income'
                      ? '+'
                      : ''}
                  {formatPaise(row.amount)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {pageCount > 1 ? (
        <Pagination
          aria-label="Transaction pages"
          page={current}
          pageCount={pageCount}
          onPageChange={(next) => setPage(next)}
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
