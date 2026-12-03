import { expect, test } from 'bun:test'

import { Category, CategoryId } from '@daily-finance/domain'

import { createTestDeps, errorCodeOf } from '../testing'
import { createCategory } from './categories'

test('createCategory saves a normalized, active category', async () => {
  const deps = createTestDeps()
  const category = await createCategory(deps, {
    name: '  Food   &  Dining ',
    type: 'expense',
  })
  expect(category).toEqual({
    id: CategoryId.of('id-1'),
    name: 'Food & Dining',
    type: 'expense',
    archived: false,
  })
  expect(await deps.categories.findById(category.id)).toEqual(category)
})

test('duplicate names of the same type conflict, ignoring case and spacing', async () => {
  const deps = createTestDeps()
  await createCategory(deps, { name: 'Food', type: 'expense' })
  expect(
    await errorCodeOf(createCategory(deps, { name: 'food', type: 'expense' })),
  ).toBe('CONFLICT')
  expect(
    await errorCodeOf(
      createCategory(deps, { name: '  FOOD ', type: 'expense' }),
    ),
  ).toBe('CONFLICT')
  expect(await deps.categories.list({ includeArchived: true })).toHaveLength(1)
})

test('the same name is allowed for the other type', async () => {
  const deps = createTestDeps()
  await createCategory(deps, { name: 'Gifts', type: 'expense' })
  await createCategory(deps, { name: 'Gifts', type: 'income' })
  expect(await deps.categories.list()).toHaveLength(2)
})

test('an archived category still blocks its name', async () => {
  const deps = createTestDeps()
  const old = await createCategory(deps, { name: 'Old', type: 'expense' })
  await deps.categories.save(Category.archive(old))
  expect(
    await errorCodeOf(createCategory(deps, { name: 'old', type: 'expense' })),
  ).toBe('CONFLICT')
})

test('invalid names are rejected by the domain', async () => {
  const deps = createTestDeps()
  expect(
    await errorCodeOf(createCategory(deps, { name: '   ', type: 'income' })),
  ).toBe('INVALID_CATEGORY')
  expect(await deps.categories.list()).toHaveLength(0)
})
