import { expect, test } from 'bun:test'

import {
  InvalidInput,
  kindOf,
  optionalDay,
  optionalKind,
  record,
  requiredDay,
  requiredText,
  rupees,
} from './validate'

const rejects = (fn: () => unknown) => expect(fn).toThrow(InvalidInput)

test('input must be an object', () => {
  rejects(() => record(null))
  rejects(() => record([]))
  rejects(() => record('text'))
  expect(record({ a: 1 })).toEqual({ a: 1 })
})

test('required text must be present, non-blank and short enough', () => {
  rejects(() => requiredText(undefined, 'Name', 10))
  rejects(() => requiredText('   ', 'Name', 10))
  rejects(() => requiredText('x'.repeat(11), 'Name', 10))
  expect(requiredText(' Savings ', 'Name', 10)).toBe(' Savings ')
})

test('dates must be real calendar days', () => {
  expect(requiredDay('2026-01-31', 'Date')).toBe('2026-01-31')
  rejects(() => requiredDay('2026-13-01', 'Date'))
  rejects(() => requiredDay('2026-01-00', 'Date'))
  rejects(() => requiredDay('05/01/2026', 'Date'))
  rejects(() => requiredDay(undefined, 'Date'))
  expect(optionalDay('', 'From')).toBeUndefined()
  rejects(() => optionalDay('yesterday', 'From'))
})

test('amounts are rupees as typed, and blank only when optional', () => {
  expect(rupees('250', 'Amount')).toBe('250')
  expect(rupees('250.50', 'Amount')).toBe('250.50')
  expect(rupees('-1500', 'Opening balance', true)).toBe('-1500')
  expect(rupees('', 'Opening balance', true)).toBe('')
  rejects(() => rupees('', 'Amount'))
  rejects(() => rupees('1.234', 'Amount'))
  rejects(() => rupees('12a', 'Amount'))
  rejects(() => rupees(250, 'Amount'))
})

test('types are only the three kinds, and filters may be left out', () => {
  expect(kindOf('income')).toBe('income')
  rejects(() => kindOf('refund'))
  expect(optionalKind('all')).toBeUndefined()
  expect(optionalKind(undefined)).toBeUndefined()
  expect(optionalKind('transfer')).toBe('transfer')
  rejects(() => optionalKind('loan'))
})
