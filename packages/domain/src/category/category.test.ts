import { expect, test } from 'bun:test'

import { errorCode } from '../shared/test-helpers'
import { Category, CategoryId } from './category'

const food = () =>
  Category.create({
    id: CategoryId.of('food'),
    name: '  Food   &  Dining ',
    type: 'expense',
  })

test('create is active, trims and collapses whitespace in the name', () => {
  expect(food()).toEqual({
    id: CategoryId.of('food'),
    name: 'Food & Dining',
    type: 'expense',
    archived: false,
  })
})

test('create rejects blank names, bad types and blank ids', () => {
  const base = { id: CategoryId.of('c'), name: 'X', type: 'income' } as const
  expect(errorCode(() => Category.create({ ...base, name: '' }))).toBe(
    'INVALID_CATEGORY',
  )
  expect(errorCode(() => Category.create({ ...base, name: '   ' }))).toBe(
    'INVALID_CATEGORY',
  )
  expect(
    // @ts-expect-error simulating untyped input
    errorCode(() => Category.create({ ...base, type: 'transfer' })),
  ).toBe('INVALID_CATEGORY')
  expect(errorCode(() => CategoryId.of('  '))).toBe('INVALID_CATEGORY')
  expect(String(CategoryId.of('  food '))).toBe('food')
})

test('rename applies the name rules and keeps id, type and archived state', () => {
  const archived = Category.archive(food())
  const renamed = Category.rename(archived, '  Eating   Out ')
  expect(renamed.name).toBe('Eating Out')
  expect(renamed.id).toBe(archived.id)
  expect(renamed.type).toBe('expense')
  expect(renamed.archived).toBe(true)
  expect(errorCode(() => Category.rename(food(), '  '))).toBe(
    'INVALID_CATEGORY',
  )
})

test('archive and unarchive are reversible and idempotent', () => {
  const active = food()
  const archived = Category.archive(active)
  expect(archived.archived).toBe(true)
  expect(active.archived).toBe(false)
  expect(Category.archive(archived)).toBe(archived)

  const restored = Category.unarchive(archived)
  expect(restored.archived).toBe(false)
  expect(Category.unarchive(restored)).toBe(restored)
})
