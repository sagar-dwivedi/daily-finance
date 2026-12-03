import {
  createFileRoute,
  type ErrorComponentProps,
} from '@tanstack/react-router'

import { DashboardView } from '#/features/dashboard/DashboardView'
import { getDashboard } from '#/features/dashboard/server'
import { NO_STORE } from '#/lib/no-store'

export const Route = createFileRoute('/')({
  headers: () => ({ 'Cache-Control': NO_STORE }),
  loader: () => getDashboard(),
  component: Dashboard,
  errorComponent: DashboardError,
})

function Dashboard() {
  return <DashboardView data={Route.useLoaderData()} />
}

function DashboardError({ error }: ErrorComponentProps) {
  const message =
    error instanceof Error ? error.message : 'Something went wrong'
  return (
    <p role="alert" className="rounded-xl bg-danger-soft p-5 text-danger">
      {message}
    </p>
  )
}
