import { expect, test } from 'bun:test'

import { DomainError } from '../errors'
import { Money } from './money'

const code = (fn: () => unknown) => {
  try {
    fn()
  } catch (e) {
    return e instanceof DomainError ? e.code : 'OTHER'
  }
  return 'NONE'
}

test('adds and subtracts amounts', () => {
  const a = Money.create(1050)
  const b = Money.create(250)
  expect(Money.add(a, b)).toEqual({ amount: 1300 })
  expect(Money.subtract(a, b)).toEqual({ amount: 800 })
})

test('rejects non-integer and unsafe amounts', () => {
  expect(code(() => Money.create(10.5))).toBe('INVALID_MONEY')
  expect(code(() => Money.create(Number.MAX_SAFE_INTEGER + 1))).toBe(
    'INVALID_MONEY',
  )
})

test('isPositive', () => {
  expect(Money.isPositive(Money.create(1))).toBe(true)
  expect(Money.isPositive(Money.create(0))).toBe(false)
  expect(Money.isPositive(Money.create(-1))).toBe(false)
})

test('add and subtract reject results outside the safe integer range', () => {
  const max = Money.create(Number.MAX_SAFE_INTEGER)
  const min = Money.create(-Number.MAX_SAFE_INTEGER)
  const one = Money.create(1)
  expect(code(() => Money.add(max, one))).toBe('INVALID_MONEY')
  expect(code(() => Money.subtract(min, one))).toBe('INVALID_MONEY')
  expect(Money.add(max, Money.create(0)).amount).toBe(Number.MAX_SAFE_INTEGER)
})
