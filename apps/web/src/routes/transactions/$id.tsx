import { createFileRoute, Link, notFound } from '@tanstack/react-router'

import {
  getFormOptions,
  getTransactionForEdit,
} from '#/features/transactions/server'
import { TransactionForm } from '#/features/transactions/TransactionForm'
import { NO_STORE } from '#/lib/no-store'

export const Route = createFileRoute('/transactions/$id')({
  loader: async ({ params }) => {
    const [initial, options] = await Promise.all([
      getTransactionForEdit({ data: { id: params.id } }),
      getFormOptions(),
    ])
    if (!initial) throw notFound()
    return { initial, options }
  },
  headers: () => ({ 'Cache-Control': NO_STORE }),
  component: EditTransactionPage,
  notFoundComponent: () => (
    <div className="space-y-4 py-16 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">
        Transaction not found
      </h1>
      <p className="text-subtle">It may have been removed or never existed.</p>
      <Link
        to="/transactions"
        className="text-brand underline underline-offset-4"
      >
        Back to transactions
      </Link>
    </div>
  ),
})

function EditTransactionPage() {
  const { initial, options } = Route.useLoaderData()
  return <TransactionForm mode="edit" options={options} initial={initial} />
}
