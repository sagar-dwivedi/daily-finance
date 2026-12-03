import { createFileRoute } from '@tanstack/react-router'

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
    return { initial, options }
  },
  headers: () => ({ 'Cache-Control': NO_STORE }),
  component: EditTransactionPage,
})

function EditTransactionPage() {
  const { initial, options } = Route.useLoaderData()
  return <TransactionForm mode="edit" options={options} initial={initial} />
}
