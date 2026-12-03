export type DomainErrorCode =
  | 'INVALID_MONEY'
  | 'INVALID_ACCOUNT'
  | 'INVALID_TRANSACTION'
  | 'INVALID_CATEGORY'

export class DomainError extends Error {
  constructor(
    readonly code: DomainErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'DomainError'
  }
}
