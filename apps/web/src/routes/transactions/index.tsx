import {
  createFileRoute,
  type ErrorComponentProps,
} from '@tanstack/react-router'

import {
  getFormOptions,
  listTransactions,
} from '#/features/transactions/server'
import { TransactionsView } from '#/features/transactions/TransactionsView'
import type { TransactionSearch, TxKind } from '#/features/transactions/types'
import { NO_STORE } from '#/lib/no-store'
import { optionalDay, pageNumber } from '#/lib/validate'

const KINDS: readonly TxKind[] = ['income', 'expense', 'transfer']

/** A malformed date in the URL drops that filter instead of failing the page. */
function day(value: unknown): string | undefined {
  try {
    return optionalDay(value, 'date')
  } catch {
    return undefined
  }
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined
}

export const Route = createFileRoute('/transactions/')({
  validateSearch: (search: Record<string, unknown>): TransactionSearch => {
    const type = text(search.type)
    return {
      from: day(search.from),
      to: day(search.to),
      accountId: text(search.accountId),
      categoryId: text(search.categoryId),
      type: KINDS.find((kind) => kind === type),
      page: pageNumber(search.page),
    }
  },
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => {
    const [list, options] = await Promise.all([
      listTransactions({ data: deps }),
      getFormOptions(),
    ])
    return { list, options }
  },
  head: () => ({ meta: [{ title: 'Transactions · Daily Finance' }] }),
  headers: () => ({ 'Cache-Control': NO_STORE }),
  component: TransactionsPage,
  errorComponent: TransactionsError,
})

function TransactionsPage() {
  const { list, options } = Route.useLoaderData()
  // The page belongs to the list, not to the filters shown above it.
  const { page: _page, ...filters } = Route.useSearch()
  return <TransactionsView list={list} options={options} filters={filters} />
}

function TransactionsError({ error }: ErrorComponentProps) {
  const message =
    error instanceof Error ? error.message : 'Something went wrong'
  return (
    <p role="alert" className="rounded-xl bg-danger-soft p-5 text-danger">
      {message}
    </p>
  )
}
