import { DomainError } from '../shared/errors'

export type CategoryId = string & { readonly __brand: 'CategoryId' }

function invalid(message: string): never {
  throw new DomainError('INVALID_CATEGORY', message)
}

export const CategoryId = {
  of(value: string): CategoryId {
    const id = value.trim()
    if (!id) invalid('Category id cannot be empty')

    // Branded ids can only be created via a cast, validated above.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    return id as CategoryId
  },
}

export type CategoryType = 'income' | 'expense'

function isCategoryType(value: string): value is CategoryType {
  return value === 'income' || value === 'expense'
}

export type Category = Readonly<{
  id: CategoryId
  name: string
  /** Fixed at creation: switching it would orphan existing transactions. */
  type: CategoryType
  archived: boolean
}>

function normalizeName(name: string): string {
  const normalized = name.trim().replace(/\s+/g, ' ')
  if (!normalized) invalid('Category name cannot be empty')
  return normalized
}

export const Category = {
  create(input: {
    id: CategoryId
    name: string
    type: CategoryType
  }): Category {
    if (!isCategoryType(input.type))
      invalid('Category type must be income or expense')

    return {
      id: input.id,
      name: normalizeName(input.name),
      type: input.type,
      archived: false,
    }
  },

  rename(category: Category, name: string): Category {
    return { ...category, name: normalizeName(name) }
  },

  /** Idempotent. */
  archive(category: Category): Category {
    return category.archived ? category : { ...category, archived: true }
  },

  /** Idempotent. */
  unarchive(category: Category): Category {
    return category.archived ? { ...category, archived: false } : category
  },
}
