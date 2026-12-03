import { t } from 'elysia'

// Wire format for the HTTP boundary. These check shape only; business rules
// (positive amounts, active accounts, ...) are enforced by the domain and the
// application layer, and surface as 422s.

export const Id = t.String({ minLength: 1, maxLength: 200 })

/** UTC or offset ISO-8601 instant, e.g. 2026-01-10T10:00:00Z. */
export const Instant = t.String({
  maxLength: 40,
  pattern:
    '^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d{1,9})?(Z|[+-]\\d{2}:\\d{2})$',
})

/** Integer paise. */
export const Paise = t.Integer({
  minimum: -Number.MAX_SAFE_INTEGER,
  maximum: Number.MAX_SAFE_INTEGER,
})

export const Description = t.String({ maxLength: 500 })

export const ErrorResponse = t.Object({
  error: t.Object({
    code: t.String(),
    message: t.String(),
  }),
})

/** Error bodies every route can return, so OpenAPI documents them. */
export const ErrorResponses = {
  400: ErrorResponse,
  404: ErrorResponse,
  409: ErrorResponse,
  422: ErrorResponse,
  500: ErrorResponse,
} as const
