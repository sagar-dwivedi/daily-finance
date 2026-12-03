import {
  createFileRoute,
  type ErrorComponentProps,
} from '@tanstack/react-router'

import { DashboardView } from '#/features/dashboard/DashboardView'
import { getDashboard } from '#/features/dashboard/server'

export const Route = createFileRoute('/')({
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
    <p role="alert" className="rounded-xl bg-rose-50 p-5 text-rose-700">
      {message}
    </p>
  )
}
