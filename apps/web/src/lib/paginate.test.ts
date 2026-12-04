import { expect, test } from 'bun:test'

import { paginate } from './paginate'

const ten = Array.from({ length: 10 }, (_, i) => i)

test('returns the requested page of items', () => {
  expect(paginate(ten, 2, 4)).toEqual({
    items: [4, 5, 6, 7],
    page: 2,
    pageCount: 3,
  })
})

test('the last page may be short', () => {
  expect(paginate(ten, 3, 4).items).toEqual([8, 9])
})

test('a page outside the range is clamped', () => {
  expect(paginate(ten, 99, 4).page).toBe(3)
  expect(paginate(ten, 0, 4).page).toBe(1)
})

test('an empty list is one empty page', () => {
  expect(paginate([], 5, 4)).toEqual({ items: [], page: 1, pageCount: 1 })
})
