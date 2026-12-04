import { expect, test } from 'bun:test'

import { instantToDateInput, monthStart } from './dates'

test('the month starts on the first day, in IST', () => {
  const { start, label } = monthStart()
  expect(instantToDateInput(start).endsWith('-01')).toBe(true)
  expect(label).toMatch(/^[A-Za-z]+ \d{4}$/)
})
