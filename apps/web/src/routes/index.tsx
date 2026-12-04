import { createFileRoute } from '@tanstack/react-router'

import { DashboardView } from '#/features/dashboard/DashboardView'
import { getDashboard } from '#/features/dashboard/server'
import { NO_STORE } from '#/lib/no-store'

export const Route = createFileRoute('/')({
  loader: () => getDashboard(),
  head: () => ({ meta: [{ title: 'Overview · Daily Finance' }] }),
  headers: () => ({ 'Cache-Control': NO_STORE }),
  component: Dashboard,
})

function Dashboard() {
  return <DashboardView data={Route.useLoaderData()} />
}
