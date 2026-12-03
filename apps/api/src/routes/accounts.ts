import { Elysia } from 'elysia'

import {
  createAccount,
  listAccounts,
  type Deps,
} from '@daily-finance/application'
import {
  AccountListResponse,
  AccountResponse,
  CreateAccountBody,
  ErrorResponses,
} from '@daily-finance/contracts'

import { toAccountResponse } from '../presenters'

export const accountRoutes = (deps: Deps) =>
  new Elysia({ prefix: '/accounts' }).guard(
    { schema: 'merge', response: ErrorResponses },
    (app) =>
      app
        .get('', { response: { 200: AccountListResponse } }, async () =>
          (await listAccounts(deps)).map(toAccountResponse),
        )
        .post(
          '',
          { body: CreateAccountBody, response: { 201: AccountResponse } },
          async ({ body, status }) =>
            status(201, toAccountResponse(await createAccount(deps, body))),
        ),
  )
