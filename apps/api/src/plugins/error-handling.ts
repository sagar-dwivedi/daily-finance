import { Elysia, NotFound, ValidationError } from 'elysia'

import {
  ApplicationError,
  type ApplicationErrorCode,
} from '@daily-finance/application'
import { DomainError } from '@daily-finance/domain'

import { RequestError } from '../errors'

const applicationStatus: Record<ApplicationErrorCode, number> = {
  NOT_FOUND: 404,
  CONFLICT: 409,
  RULE_VIOLATION: 422,
}

function errorBody(code: string, message: string) {
  return { error: { code, message } }
}

/**
 * Maps every failure to one response shape. Only errors we raise deliberately
 * reach the client; anything else is logged and returned as a generic 500.
 */
export const errorHandling = new Elysia({
  name: 'error-handling',
  as: 'global',
})
  .onError(ValidationError, ({ error, set }) => {
    set.status = 400
    return errorBody('VALIDATION', error.message)
  })
  .onError(RequestError, ({ error, set }) => {
    set.status = 400
    return errorBody('BAD_REQUEST', error.message)
  })
  .onError(ApplicationError, ({ error, set }) => {
    set.status = applicationStatus[error.code]
    return errorBody(error.code, error.message)
  })
  .onError(DomainError, ({ error, set }) => {
    set.status = 422
    return errorBody(error.code, error.message)
  })
  .onError(NotFound, ({ set }) => {
    set.status = 404
    return errorBody('NOT_FOUND', 'Route not found')
  })
  .onError(({ error, set }) => {
    console.error(error)
    set.status = 500
    return errorBody('INTERNAL', 'Internal server error')
  })
