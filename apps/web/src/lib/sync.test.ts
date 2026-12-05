import { expect, test } from 'bun:test'

import { backoff } from './sync'

test('retries quickly at first, then settles into a calm pace', () => {
  expect([0, 1, 2, 3].map(backoff)).toEqual([5_000, 15_000, 45_000, 120_000])
  expect(backoff(50)).toBe(120_000)
})
