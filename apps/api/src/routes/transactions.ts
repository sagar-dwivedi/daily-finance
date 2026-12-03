import { Elysia } from 'elysia'

import {
  deleteTransaction,
  editTransaction,
  getTransaction,
  listTransactions,
  recordTransaction,
  type Deps,
  type EditTransactionInput,
} from '@daily-finance/application'
import {
  CreateTransactionBody,
  EditTransactionBody,
  ErrorResponses,
  TransactionListQuery,
  TransactionListResponse,
  TransactionResponse,
} from '@daily-finance/contracts'

import { parseInstant } from '../errors'
import { toTransactionResponse } from '../presenters'

export const transactionRoutes = (deps: Deps) =>
  new Elysia({ prefix: '/transactions' }).guard(
    { schema: 'merge', response: ErrorResponses },
    (app) =>
      app
        .get(
          '',
          {
            query: TransactionListQuery,
            response: { 200: TransactionListResponse },
          },
          async ({ query: { from, to, ...rest } }) =>
            (
              await listTransactions(deps, {
                ...rest,
                ...(from === undefined ? {} : { from: parseInstant(from) }),
                ...(to === undefined ? {} : { to: parseInstant(to) }),
              })
            ).map(toTransactionResponse),
        )
        .get(
          '/:id',
          { response: { 200: TransactionResponse } },
          async ({ params }) =>
            toTransactionResponse(
              await getTransaction(deps, { id: params.id }),
            ),
        )
        .post(
          '',
          {
            body: CreateTransactionBody,
            response: { 201: TransactionResponse },
          },
          async ({ body, status }) => {
            const tx = await recordTransaction(deps, {
              ...body,
              occurredAt: parseInstant(body.occurredAt),
            })
            return status(201, toTransactionResponse(tx))
          },
        )
        .patch(
          '/:id',
          { body: EditTransactionBody, response: { 200: TransactionResponse } },
          async ({ params, body }) => {
            // `null` clears; an omitted key keeps the stored value.
            const input: EditTransactionInput = {
              id: params.id,
              ...(body.amount === undefined ? {} : { amount: body.amount }),
              ...(body.occurredAt === undefined
                ? {}
                : { occurredAt: parseInstant(body.occurredAt) }),
              ...('description' in body
                ? { description: body.description ?? undefined }
                : {}),
              ...('categoryId' in body
                ? { categoryId: body.categoryId ?? undefined }
                : {}),
            }
            return toTransactionResponse(await editTransaction(deps, input))
          },
        )
        .delete(
          '/:id',
          { response: { 200: TransactionResponse } },
          async ({ params }) =>
            toTransactionResponse(
              await deleteTransaction(deps, { id: params.id }),
            ),
        ),
  )
