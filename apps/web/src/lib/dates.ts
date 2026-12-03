// Server-side only: uses Temporal, which the Bun runtime provides.

/** The calendar date of an instant in India Standard Time, e.g. "5 Jan 2026". */
export function formatDate(instant: string): string {
  return Temporal.Instant.from(instant)
    .toZonedDateTimeISO('Asia/Kolkata')
    .toPlainDate()
    .toLocaleString('en-IN', { dateStyle: 'medium' })
}
