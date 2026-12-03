export type ApplicationErrorCode = 'NOT_FOUND' | 'CONFLICT' | 'RULE_VIOLATION'

/** Cross-entity failures; single-entity rule failures stay `DomainError`. */
export class ApplicationError extends Error {
  constructor(
    readonly code: ApplicationErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'ApplicationError'
  }
}
