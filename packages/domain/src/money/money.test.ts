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

test('adds and subtracts same-currency amounts', () => {
  const a = Money.create(1050, 'INR')
  const b = Money.create(250, 'INR')
  expect(Money.add(a, b)).toEqual({ amount: 1300, currency: 'INR' })
  expect(Money.subtract(a, b)).toEqual({ amount: 800, currency: 'INR' })
})

test('rejects non-integer and unsafe amounts', () => {
  expect(code(() => Money.create(10.5, 'USD'))).toBe('INVALID_MONEY')
  expect(code(() => Money.create(Number.MAX_SAFE_INTEGER + 1, 'USD'))).toBe(
    'INVALID_MONEY',
  )
})

test('rejects mixed currencies', () => {
  const inr = Money.create(100, 'INR')
  const usd = Money.create(100, 'USD')
  expect(code(() => Money.add(inr, usd))).toBe('CURRENCY_MISMATCH')
  expect(code(() => Money.subtract(inr, usd))).toBe('CURRENCY_MISMATCH')
})

test('isPositive', () => {
  expect(Money.isPositive(Money.create(1, 'EUR'))).toBe(true)
  expect(Money.isPositive(Money.create(0, 'EUR'))).toBe(false)
  expect(Money.isPositive(Money.create(-1, 'EUR'))).toBe(false)
})

test('rejects unsupported currencies at runtime', () => {
  // @ts-expect-error simulating untyped input
  expect(code(() => Money.create(100, 'XYZ'))).toBe('INVALID_MONEY')
})

test('add and subtract reject results outside the safe integer range', () => {
  const max = Money.create(Number.MAX_SAFE_INTEGER, 'INR')
  const min = Money.create(-Number.MAX_SAFE_INTEGER, 'INR')
  const one = Money.create(1, 'INR')
  expect(code(() => Money.add(max, one))).toBe('INVALID_MONEY')
  expect(code(() => Money.subtract(min, one))).toBe('INVALID_MONEY')
  expect(Money.add(max, Money.create(0, 'INR')).amount).toBe(
    Number.MAX_SAFE_INTEGER,
  )
})
