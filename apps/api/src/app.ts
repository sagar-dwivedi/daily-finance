import { openapi } from '@elysia/openapi'
import { Elysia } from 'elysia'

import type { Deps } from '@daily-finance/application'

import { errorHandling } from './plugins/error-handling'
import { accountRoutes } from './routes/accounts'
import { categoryRoutes } from './routes/categories'
import { transactionRoutes } from './routes/transactions'

/**
 * Builds the HTTP app over the given dependencies. Nothing is started here.
 * `docs` serves the OpenAPI document and Scalar UI; off by default.
 */
export function createApp(deps: Deps, options: { docs?: boolean } = {}) {
  const app = new Elysia()
    .use(errorHandling)
    .use(accountRoutes(deps))
    .use(categoryRoutes(deps))
    .use(transactionRoutes(deps))

  return options.docs ? app.use(openapi()) : app
}
