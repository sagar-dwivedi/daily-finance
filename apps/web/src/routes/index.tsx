import { createFileRoute } from '@tanstack/react-router'

import { DashboardView } from '#/features/dashboard/DashboardView'
import { getDashboard } from '#/features/dashboard/server'
import { NO_STORE } from '#/lib/no-store'

export const Route = createFileRoute('/')({
  // `?period=last` shows last month's totals; anything else is this month.
  validateSearch: (search: Record<string, unknown>): { period?: 'last' } => ({
    period: search.period === 'last' ? 'last' : undefined,
  }),
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => getDashboard({ data: deps }),
  head: () => ({ meta: [{ title: 'Overview · Daily Finance' }] }),
  headers: () => ({ 'Cache-Control': NO_STORE }),
  component: Dashboard,
})

function Dashboard() {
  return <DashboardView data={Route.useLoaderData()} />
}
