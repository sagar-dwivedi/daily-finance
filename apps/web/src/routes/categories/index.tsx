import { createFileRoute } from '@tanstack/react-router'

import { CategoriesView } from '#/features/categories/CategoriesView'
import { listCategoryRows } from '#/features/categories/server'
import { NO_STORE } from '#/lib/no-store'

export const Route = createFileRoute('/categories/')({
  loader: () => listCategoryRows(),
  head: () => ({ meta: [{ title: 'Categories · Daily Finance' }] }),
  headers: () => ({ 'Cache-Control': NO_STORE }),
  component: CategoriesPage,
})

function CategoriesPage() {
  return <CategoriesView categories={Route.useLoaderData()} />
}
