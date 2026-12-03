/** Fixed millisecond precision, so text order equals time order. */
export function toDbInstant(instant: Temporal.Instant): string {
  return instant.toString({ fractionalSecondDigits: 3 })
}

export function fromDbInstant(value: string): Temporal.Instant {
  return Temporal.Instant.from(value)
}
