import { createFileRoute } from '@tanstack/react-router'

import { AccountsView } from '#/features/accounts/AccountsView'
import { listAccounts } from '#/features/accounts/server'
import { NO_STORE } from '#/lib/no-store'
import { RouteError } from '#/components/layout/RouteError'

export const Route = createFileRoute('/accounts/')({
  loader: () => listAccounts(),
  head: () => ({ meta: [{ title: 'Accounts · Daily Finance' }] }),
  headers: () => ({ 'Cache-Control': NO_STORE }),
  component: AccountsPage,
  errorComponent: RouteError,
})

function AccountsPage() {
  return <AccountsView accounts={Route.useLoaderData()} />
}

