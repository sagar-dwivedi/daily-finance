import { expect, test } from 'bun:test'

import { instantToDateInput, isOnOrAfter, monthStart } from './dates'

test('the month starts on the first day, in IST', () => {
  const { start, label } = monthStart()
  expect(instantToDateInput(start).endsWith('-01')).toBe(true)
  expect(label).toMatch(/^[A-Za-z]+ \d{4}$/)
})

test('isOnOrAfter compares instants, not strings', () => {
  // Same moment, different precision: a string compare would get this wrong.
  expect(isOnOrAfter('2026-11-30T18:30:00.000Z', '2026-11-30T18:30:00Z')).toBe(
    true,
  )
  expect(isOnOrAfter('2026-11-30T18:29:59.999Z', '2026-11-30T18:30:00Z')).toBe(
    false,
  )
})
