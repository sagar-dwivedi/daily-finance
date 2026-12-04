// Server-side only: uses Temporal, which the Bun runtime provides. Calendar
// dates are India Standard Time, which is what the user sees and types.
// oxlint-disable-next-line import/no-unassigned-import -- side-effect import marks this file server-only
import '@tanstack/react-start/server-only'
// Global `Temporal` types for editors whose bundled TypeScript predates the
// built-in lib (the same import the domain package uses).
// oxlint-disable-next-line import/no-empty-named-blocks
import type {} from 'temporal-spec/global'

const ZONE = 'Asia/Kolkata'

/** The calendar date of an instant, e.g. "5 Jan 2026". */
export function formatDate(instant: string): string {
  return Temporal.Instant.from(instant)
    .toZonedDateTimeISO(ZONE)
    .toPlainDate()
    .toLocaleString('en-IN', { dateStyle: 'medium' })
}

/** "2026-01-05" -> the instant at the start of that day in IST. */
export function dayStart(date: string): string {
  return Temporal.PlainDate.from(date)
    .toZonedDateTime({ timeZone: ZONE })
    .toInstant()
    .toString()
}

/** The start of the day after `date`; a filter bound that makes `date` inclusive. */
export function dayAfter(date: string): string {
  return dayStart(Temporal.PlainDate.from(date).add({ days: 1 }).toString())
}

/** An instant as the "YYYY-MM-DD" a date input shows, in IST. */
export function instantToDateInput(instant: string): string {
  return Temporal.Instant.from(instant)
    .toZonedDateTimeISO(ZONE)
    .toPlainDate()
    .toString()
}

export function todayInput(): string {
  return Temporal.Now.plainDateISO(ZONE).toString()
}

/** The current month in IST: the instant it started, and a label like "December 2026". */
export function monthStart(): { start: string; label: string } {
  const first = Temporal.Now.plainDateISO(ZONE).with({ day: 1 })
  return {
    start: dayStart(first.toString()),
    label: first.toLocaleString('en-IN', { month: 'long', year: 'numeric' }),
  }
}

/** Whether an instant is at or after a boundary instant. */
export function isOnOrAfter(instant: string, boundary: string): boolean {
  return (
    Temporal.Instant.compare(
      Temporal.Instant.from(instant),
      Temporal.Instant.from(boundary),
    ) >= 0
  )
}
