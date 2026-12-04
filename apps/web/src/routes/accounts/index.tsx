import {
  createFileRoute,
  type ErrorComponentProps,
} from '@tanstack/react-router'

import { AccountsView } from '#/features/accounts/AccountsView'
import { listAccounts } from '#/features/accounts/server'
import { NO_STORE } from '#/lib/no-store'

export const Route = createFileRoute('/accounts/')({
  loader: () => listAccounts(),
  head: () => ({ meta: [{ title: 'Accounts · Daily Finance' }] }),
  headers: () => ({ 'Cache-Control': NO_STORE }),
  component: AccountsPage,
  errorComponent: AccountsError,
})

function AccountsPage() {
  return <AccountsView accounts={Route.useLoaderData()} />
}

function AccountsError({ error }: ErrorComponentProps) {
  const message =
    error instanceof Error ? error.message : 'Something went wrong'
  return (
    <p role="alert" className="rounded-xl bg-danger-soft p-5 text-danger">
      {message}
    </p>
  )
}
