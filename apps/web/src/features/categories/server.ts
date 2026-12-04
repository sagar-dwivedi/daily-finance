import { createServerFn } from '@tanstack/react-start'

import { apiGet, apiPost } from '#/lib/api'
import { noStore } from '#/lib/no-store'
import { record, requiredText } from '#/lib/validate'
import type { CategoryResponse } from '@daily-finance/contracts'

export type CategoryRow = CategoryResponse
export type CategoryType = CategoryRow['type']

const ID_MAX = 200

function parseId(input: unknown): string {
  return requiredText(record(input).id, 'Category', ID_MAX)
}

/** Every category, active first, then by name. */
export const listCategoryRows = createServerFn({ method: 'GET' }).handler(
  async (): Promise<CategoryRow[]> => {
    noStore()
    const categories = await apiGet<CategoryResponse[]>(
      '/categories?includeArchived=true',
    )
    return categories.toSorted(
      (a, b) =>
        Number(a.archived) - Number(b.archived) || a.name.localeCompare(b.name),
    )
  },
)

export const createCategory = createServerFn({ method: 'POST' })
  .validator((input: unknown) => {
    const data = record(input)
    const type = data.type === 'income' ? 'income' : 'expense'
    return { name: requiredText(data.name, 'Name', 100).trim(), type }
  })
  .handler(async ({ data }) => {
    noStore()
    const category = await apiPost<CategoryResponse>('/categories', data)
    return { id: category.id }
  })

export const archiveCategory = createServerFn({ method: 'POST' })
  .validator((input: unknown) => ({ id: parseId(input) }))
  .handler(async ({ data }) => {
    noStore()
    await apiPost<CategoryResponse>(`/categories/${data.id}/archive`, {})
    return { id: data.id }
  })

export const unarchiveCategory = createServerFn({ method: 'POST' })
  .validator((input: unknown) => ({ id: parseId(input) }))
  .handler(async ({ data }) => {
    noStore()
    await apiPost<CategoryResponse>(`/categories/${data.id}/unarchive`, {})
    return { id: data.id }
  })
