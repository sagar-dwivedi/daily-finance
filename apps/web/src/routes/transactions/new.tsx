import { createFileRoute } from '@tanstack/react-router'

import { getFormOptions } from '#/features/transactions/server'
import { TransactionForm } from '#/features/transactions/TransactionForm'
import { NO_STORE } from '#/lib/no-store'

export const Route = createFileRoute('/transactions/new')({
  headers: () => ({ 'Cache-Control': NO_STORE }),
  loader: () => getFormOptions(),
  component: NewTransactionPage,
})

function NewTransactionPage() {
  return <TransactionForm mode="create" options={Route.useLoaderData()} />
}
