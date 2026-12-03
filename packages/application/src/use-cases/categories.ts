import { Category, CategoryId, type CategoryType } from '@daily-finance/domain'

import { ApplicationError } from '../errors'
import type { CategoryFilter, Deps } from '../ports'

export async function createCategory(
  deps: Deps,
  input: { name: string; type: CategoryType },
): Promise<Category> {
  const category = Category.create({
    id: CategoryId.of(deps.ids.next()),
    name: input.name,
    type: input.type,
  })

  // Names are unique per type, ignoring case; archived ones still count.
  const existing = await deps.categories.findByName(
    category.type,
    category.name,
  )
  if (existing) {
    throw new ApplicationError(
      'CONFLICT',
      `A ${category.type} category named "${existing.name}" already exists`,
    )
  }

  await deps.categories.save(category)
  return category
}

export function listCategories(
  deps: Deps,
  filter: CategoryFilter = {},
): Promise<Category[]> {
  return deps.categories.list(filter)
}

async function requireCategory(deps: Deps, id: string): Promise<Category> {
  const category = await deps.categories.findById(CategoryId.of(id))
  if (!category)
    throw new ApplicationError('NOT_FOUND', `Category ${id} not found`)
  return category
}

export async function archiveCategory(
  deps: Deps,
  input: { id: string },
): Promise<Category> {
  const archived = Category.archive(await requireCategory(deps, input.id))
  await deps.categories.save(archived)
  return archived
}

export async function unarchiveCategory(
  deps: Deps,
  input: { id: string },
): Promise<Category> {
  const restored = Category.unarchive(await requireCategory(deps, input.id))
  await deps.categories.save(restored)
  return restored
}
