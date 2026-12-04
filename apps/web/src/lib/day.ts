/** A day before or after an ISO date: 2026-12-04 shifted by -1 is 2026-12-03. */
export function shiftDay(day: string, by: number): string {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, date + by))
    .toISOString()
    .slice(0, 10)
}
