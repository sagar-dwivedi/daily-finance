import {
  createFileRoute,
  type ErrorComponentProps,
} from '@tanstack/react-router'

import {
  getFormOptions,
  getTransactionForEdit,
} from '#/features/transactions/server'
import { TransactionForm } from '#/features/transactions/TransactionForm'
import { NO_STORE } from '#/lib/no-store'

export const Route = createFileRoute('/transactions/$id')({
  headers: () => ({ 'Cache-Control': NO_STORE }),
  loader: async ({ params }) => {
    const [initial, options] = await Promise.all([
      getTransactionForEdit({ data: { id: params.id } }),
      getFormOptions(),
    ])
    return { initial, options }
  },
  component: EditTransactionPage,
  errorComponent: EditTransactionError,
})

function EditTransactionPage() {
  const { initial, options } = Route.useLoaderData()
  return <TransactionForm mode="edit" options={options} initial={initial} />
}

function EditTransactionError({ error }: ErrorComponentProps) {
  const message =
    error instanceof Error ? error.message : 'Something went wrong'
  return (
    <p role="alert" className="rounded-xl bg-danger-soft p-5 text-danger">
      {message}
    </p>
  )
}
