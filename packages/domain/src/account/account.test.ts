import { expect, test } from 'bun:test'

import { Money } from '../money/money'
import { errorCode } from '../shared/test-helpers'
import { Account, AccountId } from './account'

const input = {
  id: AccountId.of('acc-1'),
  name: '  Savings ',
  openingBalance: Money.create(5000),
}

test('creates an active account with a trimmed name', () => {
  expect(Account.create(input)).toEqual({
    id: AccountId.of('acc-1'),
    name: 'Savings',
    openingBalance: { amount: 5000 },
    archived: false,
  })
})

test('rejects blank names and ids', () => {
  expect(errorCode(() => Account.create({ ...input, name: '   ' }))).toBe(
    'INVALID_ACCOUNT',
  )
  expect(errorCode(() => AccountId.of(' '))).toBe('INVALID_ACCOUNT')
})

test('archive returns a new archived account', () => {
  const account = Account.create(input)
  const archived = Account.archive(account)
  expect(archived.archived).toBe(true)
  expect(account.archived).toBe(false)
})
