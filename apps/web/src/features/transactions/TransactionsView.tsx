import { Link, useNavigate } from '@tanstack/react-router'

import { formatPaise } from '#/lib/format'

import type {
  FormOptions,
  TransactionFilters,
  TransactionRow,
  TxKind,
} from './types'

const TYPES: { value: TxKind | ''; label: string }[] = [
  { value: '', label: 'All types' },
  { value: 'income', label: 'Income' },
  { value: 'expense', label: 'Expense' },
  { value: 'transfer', label: 'Transfer' },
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
  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Transactions</h1>
        <Link
          to="/transactions/new"
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          New transaction
        </Link>
      </header>

      <Filters options={options} filters={filters} />

      {rows.length === 0 ? (
        <p className="text-slate-500">No transactions match these filters.</p>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {rows.map((row) => (
            <li key={row.id}>
              <Link
                to="/transactions/$id"
                params={{ id: row.id }}
                className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
              >
                <div>
                  <p className="font-medium">{row.title}</p>
                  <p className="text-sm text-slate-500">
                    {row.date} · {row.accounts}
                    {row.category ? ` · ${row.category}` : ''}
                  </p>
                </div>
                <p
                  className={`font-medium tabular-nums ${
                    row.kind === 'income'
                      ? 'text-emerald-600'
                      : row.kind === 'expense'
                        ? 'text-rose-600'
                        : 'text-slate-700'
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
    </div>
  )
}

function Filters({
  options,
  filters,
}: Readonly<{ options: FormOptions; filters: TransactionFilters }>) {
  const navigate = useNavigate({ from: '/transactions/' })
  const active = Object.values(filters).some((value) => value)

  // Every change replaces the URL search, so filters are shareable and the
  // loader reruns with the new values.
  function update(patch: Partial<TransactionFilters>) {
    const next: TransactionFilters = { ...filters, ...patch }
    void navigate({
      search: next,
    })
  }

  return (
    <form
      className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3 lg:grid-cols-6"
      onSubmit={(event) => event.preventDefault()}
    >
      <Field label="From">
        <input
          type="date"
          className={inputClass}
          value={filters.from ?? ''}
          onChange={(e) => update({ from: e.target.value || undefined })}
        />
      </Field>
      <Field label="To">
        <input
          type="date"
          className={inputClass}
          value={filters.to ?? ''}
          onChange={(e) => update({ to: e.target.value || undefined })}
        />
      </Field>
      <Field label="Account">
        <select
          className={inputClass}
          value={filters.accountId ?? ''}
          onChange={(e) => update({ accountId: e.target.value || undefined })}
        >
          <option value="">All accounts</option>
          {options.accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
              {a.archived ? ' (archived)' : ''}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Category">
        <select
          className={inputClass}
          value={filters.categoryId ?? ''}
          onChange={(e) => update({ categoryId: e.target.value || undefined })}
        >
          <option value="">All categories</option>
          {options.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.archived ? ' (archived)' : ''}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Type">
        <select
          className={inputClass}
          value={filters.type ?? ''}
          onChange={(e) =>
            update({
              type: asKind(e.target.value),
            })
          }
        >
          {TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </Field>
      <div className="flex items-end">
        <button
          type="button"
          disabled={!active}
          onClick={() => void navigate({ search: {} })}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          Clear filters
        </button>
      </div>
    </form>
  )
}

export const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none'

export function Field({
  label,
  children,
}: Readonly<{ label: string; children: React.ReactNode }>) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium text-slate-600">{label}</span>
      {children}
    </label>
  )
}

const KINDS: readonly TxKind[] = ['income', 'expense', 'transfer']

function asKind(value: string): TxKind | undefined {
  return KINDS.find((kind) => kind === value)
}
