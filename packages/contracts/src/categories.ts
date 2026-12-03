import { t, type UnwrapSchema } from 'elysia'

import { Id } from './common'

export const CategoryType = t.Union([t.Literal('income'), t.Literal('expense')])

export const CreateCategoryBody = t.Object({
  name: t.String({ minLength: 1, maxLength: 100 }),
  type: CategoryType,
})

export const CategoryListQuery = t.Object({
  type: t.Optional(CategoryType),
  includeArchived: t.Optional(t.Boolean()),
})

export const CategoryResponse = t.Object({
  id: Id,
  name: t.String(),
  type: CategoryType,
  archived: t.Boolean(),
})

export const CategoryListResponse = t.Array(CategoryResponse)

export type CategoryResponse = UnwrapSchema<typeof CategoryResponse>
