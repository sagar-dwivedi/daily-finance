import { expect, test } from 'bun:test'

import { shiftDay } from './day'

test('shifts a day within a month', () => {
  expect(shiftDay('2026-12-04', -1)).toBe('2026-12-03')
  expect(shiftDay('2026-12-04', 1)).toBe('2026-12-05')
})

test('crosses month and year boundaries', () => {
  expect(shiftDay('2026-12-01', -1)).toBe('2026-11-30')
  expect(shiftDay('2026-01-01', -1)).toBe('2025-12-31')
  expect(shiftDay('2028-03-01', -1)).toBe('2028-02-29')
})
