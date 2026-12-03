import { expect, test } from 'bun:test'

import { paiseToRupees, parseRupees } from './money'

test('rupees become paise without floating point error', () => {
  expect(parseRupees('250')).toBe(25000)
  expect(parseRupees('250.5')).toBe(25050)
  expect(parseRupees('0.10')).toBe(10)
  expect(parseRupees(' 1234.56 ')).toBe(123456)
})

test('malformed amounts are rejected', () => {
  for (const bad of ['', '-5', '1.234', '12a', '1,000', '.5']) {
    expect(() => parseRupees(bad)).toThrow()
  }
})

test('paise format back to two-decimal rupees', () => {
  expect(paiseToRupees(25050)).toBe('250.50')
  expect(paiseToRupees(5)).toBe('0.05')
  expect(paiseToRupees(100)).toBe('1.00')
})
