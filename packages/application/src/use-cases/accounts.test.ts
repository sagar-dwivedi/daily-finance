import { expect, test } from 'bun:test'

import { AccountId } from '@daily-finance/domain'

import { createTestDeps, errorCodeOf } from '../testing'
import { createAccount } from './accounts'

test('createAccount saves a trimmed, active account with a generated id', async () => {
  const deps = createTestDeps()
  const account = await createAccount(deps, {
    name: '  Savings ',
    openingBalance: 5000,
  })

  expect(account).toEqual({
    id: AccountId.of('id-1'),
    name: 'Savings',
    openingBalance: { amount: 5000 },
    archived: false,
  })
  expect(await deps.accounts.findById(account.id)).toEqual(account)
})

test('createAccount rejects invalid input and saves nothing', async () => {
  const deps = createTestDeps()
  expect(
    await errorCodeOf(createAccount(deps, { name: '  ', openingBalance: 0 })),
  ).toBe('INVALID_ACCOUNT')
  expect(
    await errorCodeOf(
      createAccount(deps, { name: 'Cash', openingBalance: 1.5 }),
    ),
  ).toBe('INVALID_MONEY')
  expect(await deps.accounts.list()).toHaveLength(0)
})
