import { createFileRoute } from '@tanstack/react-router'

import { getFormOptions } from '#/features/transactions/server'
import { TransactionForm } from '#/features/transactions/TransactionForm'
import type { TxKind } from '#/features/transactions/types'
import { NO_STORE } from '#/lib/no-store'

const KINDS: readonly TxKind[] = ['income', 'expense', 'transfer']

export const Route = createFileRoute('/transactions/new')({
  // `?type=income` opens the form already set to that type.
  validateSearch: (search: Record<string, unknown>): { type?: TxKind } => ({
    type: KINDS.find((kind) => kind === search.type),
  }),
  loader: () => getFormOptions(),
  headers: () => ({ 'Cache-Control': NO_STORE }),
  component: NewTransactionPage,
})

function NewTransactionPage() {
  const { type } = Route.useSearch()
  return (
    <TransactionForm
      mode="create"
      options={Route.useLoaderData()}
      initialKind={type}
    />
  )
}
