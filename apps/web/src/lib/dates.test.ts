import { expect, test } from 'bun:test'

import { instantToDateInput, monthRange } from './dates'

test('the month starts on the first day, in IST', () => {
  const { start, label } = monthRange()
  expect(instantToDateInput(start).endsWith('-01')).toBe(true)
  expect(label).toMatch(/^[A-Za-z]+ \d{4}$/)
})

test('a month ends where the next one starts', () => {
  const now = monthRange()
  const last = monthRange(-1)
  expect(last.end).toBe(now.start)
  expect(Date.parse(last.start)).toBeLessThan(Date.parse(last.end))
  expect(last.label).not.toBe(now.label)
})
