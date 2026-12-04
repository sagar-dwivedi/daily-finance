import { expect, test } from 'bun:test'

import { monthTotals } from './summary'

test('sums income and expense and ignores transfers', () => {
  expect(
    monthTotals([
      { type: 'income', amount: 5000 },
      { type: 'expense', amount: 1200 },
      { type: 'expense', amount: 300 },
      { type: 'transfer', amount: 99999 },
    ]),
  ).toEqual({ income: 5000, expense: 1500 })
})

test('no rows is zero', () => {
  expect(monthTotals([])).toEqual({ income: 0, expense: 0 })
})
