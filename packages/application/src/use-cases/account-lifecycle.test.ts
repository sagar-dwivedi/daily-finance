import { expect, test } from 'bun:test'

import { createTestDeps, errorCodeOf } from '../testing'
import {
  accountBalance,
  archiveAccount,
  createAccount,
  unarchiveAccount,
} from './accounts'
import { archiveCategory, createCategory } from './categories'
import { deleteTransaction, recordTransaction } from './transactions'

test('balance is opening plus signed effects, ignoring deleted transactions', async () => {
  const deps = createTestDeps()
  const cash = await createAccount(deps, { name: 'Cash', openingBalance: 1000 })
  const bank = await createAccount(deps, { name: 'Bank', openingBalance: 0 })
  const when = deps.clock.now()
  await recordTransaction(deps, {
    type: 'income',
    amount: 500,
    accountId: cash.id,
    occurredAt: when,
  })
  await recordTransaction(deps, {
    type: 'expense',
    amount: 200,
    accountId: cash.id,
    occurredAt: when,
  })
  await recordTransaction(deps, {
    type: 'transfer',
    amount: 300,
    fromAccountId: cash.id,
    toAccountId: bank.id,
    occurredAt: when,
  })
  const mistake = await recordTransaction(deps, {
    type: 'expense',
    amount: 999,
    accountId: cash.id,
    occurredAt: when,
  })
  await deleteTransaction(deps, { id: mistake.id })

  expect((await accountBalance(deps, { id: cash.id })).balance.amount).toBe(
    1000 + 500 - 200 - 300,
  )
  expect((await accountBalance(deps, { id: bank.id })).balance.amount).toBe(300)
})

test('an archived account keeps its balance but takes no new transactions', async () => {
  const deps = createTestDeps()
  const cash = await createAccount(deps, { name: 'Cash', openingBalance: 100 })
  await archiveAccount(deps, { id: cash.id })

  expect((await accountBalance(deps, { id: cash.id })).balance.amount).toBe(100)
  expect(
    await errorCodeOf(
      recordTransaction(deps, {
        type: 'income',
        amount: 1,
        accountId: cash.id,
        occurredAt: deps.clock.now(),
      }),
    ),
  ).toBe('RULE_VIOLATION')

  await unarchiveAccount(deps, { id: cash.id })
  await recordTransaction(deps, {
    type: 'income',
    amount: 1,
    accountId: cash.id,
    occurredAt: deps.clock.now(),
  })
  expect((await accountBalance(deps, { id: cash.id })).balance.amount).toBe(101)
})

test('an archived category cannot be newly assigned', async () => {
  const deps = createTestDeps()
  const cash = await createAccount(deps, { name: 'Cash', openingBalance: 0 })
  const food = await createCategory(deps, { name: 'Food', type: 'expense' })
  await archiveCategory(deps, { id: food.id })

  expect(
    await errorCodeOf(
      recordTransaction(deps, {
        type: 'expense',
        amount: 1,
        accountId: cash.id,
        categoryId: food.id,
        occurredAt: deps.clock.now(),
      }),
    ),
  ).toBe('RULE_VIOLATION')
})

test('missing accounts are NOT_FOUND', async () => {
  const deps = createTestDeps()
  expect(await errorCodeOf(accountBalance(deps, { id: 'nope' }))).toBe(
    'NOT_FOUND',
  )
  expect(await errorCodeOf(archiveAccount(deps, { id: 'nope' }))).toBe(
    'NOT_FOUND',
  )
})
