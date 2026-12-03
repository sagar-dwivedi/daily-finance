import { Elysia } from 'elysia'

import {
  archiveCategory,
  createCategory,
  listCategories,
  type Deps,
  unarchiveCategory,
} from '@daily-finance/application'
import {
  CategoryListQuery,
  CategoryListResponse,
  CategoryResponse,
  CreateCategoryBody,
  ErrorResponses,
} from '@daily-finance/contracts'

import { toCategoryResponse } from '../presenters'

export const categoryRoutes = (deps: Deps) =>
  new Elysia({ prefix: '/categories' }).guard(
    { schema: 'merge', response: ErrorResponses },
    (app) =>
      app
        .get(
          '',
          { query: CategoryListQuery, response: { 200: CategoryListResponse } },
          async ({ query }) =>
            (await listCategories(deps, query)).map(toCategoryResponse),
        )
        .post(
          '',
          { body: CreateCategoryBody, response: { 201: CategoryResponse } },
          async ({ body, status }) =>
            status(201, toCategoryResponse(await createCategory(deps, body))),
        )
        .post(
          '/:id/archive',
          { response: { 200: CategoryResponse } },
          async ({ params }) =>
            toCategoryResponse(await archiveCategory(deps, { id: params.id })),
        )
        .post(
          '/:id/unarchive',
          { response: { 200: CategoryResponse } },
          async ({ params }) =>
            toCategoryResponse(
              await unarchiveCategory(deps, { id: params.id }),
            ),
        ),
  )
