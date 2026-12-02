import { expect, test } from 'bun:test'

import { DomainError } from '../errors'
import { Money } from '../money/money'
import { Account, AccountId } from './account'

const code = (fn: () => unknown) => {
  try {
    fn()
  } catch (e) {
    return e instanceof DomainError ? e.code : 'OTHER'
  }
  return 'NONE'
}

const input = {
  id: AccountId.of('acc-1'),
  name: '  Savings ',
  openingBalance: Money.create(5000, 'INR'),
}

test('creates an active account with a trimmed name', () => {
  expect(Account.create(input)).toEqual({
    id: AccountId.of('acc-1'),
    name: 'Savings',
    openingBalance: { amount: 5000, currency: 'INR' },
    archived: false,
  })
})

test('rejects blank names and ids', () => {
  expect(code(() => Account.create({ ...input, name: '   ' }))).toBe(
    'INVALID_ACCOUNT',
  )
  expect(code(() => AccountId.of(' '))).toBe('INVALID_ACCOUNT')
})

test('archive returns a new archived account', () => {
  const account = Account.create(input)
  const archived = Account.archive(account)
  expect(archived.archived).toBe(true)
  expect(account.archived).toBe(false)
})
