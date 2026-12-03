/** Malformed input that the schema can't express, e.g. an impossible date. */
export class RequestError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'RequestError'
  }
}

export function parseInstant(value: string): Temporal.Instant {
  try {
    return Temporal.Instant.from(value)
  } catch {
    throw new RequestError(`Invalid date-time: ${value}`)
  }
}
