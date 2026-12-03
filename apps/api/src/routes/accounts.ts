import { Elysia } from 'elysia'

import {
  accountBalance,
  archiveAccount,
  createAccount,
  listAccounts,
  type Deps,
  unarchiveAccount,
} from '@daily-finance/application'
import {
  AccountBalanceResponse,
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
        )
        .get(
          '/:id/balance',
          { response: { 200: AccountBalanceResponse } },
          async ({ params }) => {
            const { accountId, balance } = await accountBalance(deps, {
              id: params.id,
            })
            return { accountId, balance: balance.amount }
          },
        )
        .post(
          '/:id/archive',
          { response: { 200: AccountResponse } },
          async ({ params }) =>
            toAccountResponse(await archiveAccount(deps, { id: params.id })),
        )
        .post(
          '/:id/unarchive',
          { response: { 200: AccountResponse } },
          async ({ params }) =>
            toAccountResponse(await unarchiveAccount(deps, { id: params.id })),
        ),
  )
