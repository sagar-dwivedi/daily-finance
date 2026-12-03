import { expect, test } from 'bun:test'

import { AccountId } from '../account/account'
import { CategoryId } from '../category/category'
import { Money } from '../money/money'
import { errorCode } from '../shared/test-helpers'
import { Transaction, TransactionId } from './transaction'

const cash = AccountId.of('cash')
const bank = AccountId.of('bank')
const now = Temporal.Instant.from('2026-01-10T10:00:00Z')
const later = Temporal.Instant.from('2026-01-11T10:00:00Z')
const occurredAt = Temporal.Instant.from('2026-01-09T00:00:00Z')

const expense = () =>
  Transaction.create(
    {
      type: 'expense',
      id: TransactionId.of('t1'),
      accountId: cash,
      amount: Money.create(500),
      description: '  lunch ',
      occurredAt,
    },
    now,
  )

const transfer = () =>
  Transaction.create(
    {
      type: 'transfer',
      id: TransactionId.of('t2'),
      fromAccountId: cash,
      toAccountId: bank,
      amount: Money.create(2000),
      occurredAt,
    },
    now,
  )

test('create sets timestamps and normalizes the description', () => {
  const tx = expense()
  expect(tx.description).toBe('lunch')
  expect(tx.createdAt.equals(now)).toBe(true)
  expect(tx.updatedAt.equals(now)).toBe(true)
  expect(tx.occurredAt.equals(occurredAt)).toBe(true)
  expect(tx.deletedAt).toBeUndefined()
})

test('blank description becomes undefined', () => {
  expect(transfer().description).toBeUndefined()
})

test('rejects non-positive amounts, blank id, same-account transfer', () => {
  const base = {
    type: 'income',
    id: TransactionId.of('t'),
    accountId: cash,
    amount: Money.create(100),
    occurredAt,
  } as const
  expect(
    errorCode(() =>
      Transaction.create({ ...base, amount: Money.create(0) }, now),
    ),
  ).toBe('INVALID_TRANSACTION')
  expect(
    errorCode(() =>
      Transaction.create({ ...base, amount: Money.create(-1) }, now),
    ),
  ).toBe('INVALID_TRANSACTION')
  expect(errorCode(() => TransactionId.of(' '))).toBe('INVALID_TRANSACTION')
  expect(
    errorCode(() =>
      Transaction.create(
        {
          type: 'transfer',
          id: TransactionId.of('t'),
          fromAccountId: cash,
          toAccountId: cash,
          amount: Money.create(1),
          occurredAt,
        },
        now,
      ),
    ),
  ).toBe('INVALID_TRANSACTION')
})

test('update changes fields, bumps updatedAt, keeps identity', () => {
  const tx = expense()
  const updated = Transaction.update(
    tx,
    { amount: Money.create(300), description: undefined },
    later,
  )
  expect(updated.amount.amount).toBe(300)
  expect(updated.description).toBeUndefined()
  expect(updated.updatedAt.equals(later)).toBe(true)
  expect(updated.createdAt.equals(now)).toBe(true)
  expect(updated.id).toBe(tx.id)
  expect(updated.type).toBe('expense')
  expect(tx.amount.amount).toBe(500)
})

test('update without description keeps it; invalid changes are rejected', () => {
  const tx = expense()
  expect(Transaction.update(tx, {}, later).description).toBe('lunch')
  expect(
    errorCode(() => Transaction.update(tx, { amount: Money.create(0) }, later)),
  ).toBe('INVALID_TRANSACTION')
})

test('remove soft-deletes, is idempotent, and blocks updates', () => {
  const removed = Transaction.remove(expense(), later)
  expect(removed.deletedAt?.equals(later)).toBe(true)
  expect(
    Transaction.remove(removed, Temporal.Instant.from('2027-01-01T00:00:00Z')),
  ).toBe(removed)
  expect(errorCode(() => Transaction.update(removed, {}, later))).toBe(
    'INVALID_TRANSACTION',
  )
})

test('effectOn gives the signed balance effect per account', () => {
  const income = Transaction.create(
    {
      type: 'income',
      id: TransactionId.of('t3'),
      accountId: cash,
      amount: Money.create(5000),
      occurredAt,
    },
    now,
  )
  expect(Transaction.effectOn(income, cash).amount).toBe(5000)
  expect(Transaction.effectOn(expense(), cash).amount).toBe(-500)
  expect(Transaction.effectOn(expense(), bank).amount).toBe(0)
  expect(Transaction.effectOn(transfer(), cash).amount).toBe(-2000)
  expect(Transaction.effectOn(transfer(), bank).amount).toBe(2000)
  expect(Transaction.effectOn(transfer(), AccountId.of('x')).amount).toBe(0)
})

test('deleted transactions have no effect', () => {
  const removed = Transaction.remove(expense(), later)
  expect(Transaction.effectOn(removed, cash).amount).toBe(0)
})

test('ids are trimmed', () => {
  expect(String(TransactionId.of('  tx-1 '))).toBe('tx-1')
  expect(String(AccountId.of('  acc-1 '))).toBe('acc-1')
})

const income = (id: string, account: AccountId, amount: number) =>
  Transaction.create(
    {
      type: 'income',
      id: TransactionId.of(id),
      accountId: account,
      amount: Money.create(amount),
      occurredAt,
    },
    now,
  )

// Balance = opening balance + sum of effects (what the application layer does).
const balance = (
  opening: number,
  account: AccountId,
  txs: readonly Transaction[],
) =>
  txs.reduce(
    (sum, tx) => Money.add(sum, Transaction.effectOn(tx, account)),
    Money.create(opening),
  ).amount

test('income only increases its own account', () => {
  const tx = income('i1', cash, 5000)
  expect(Transaction.effectOn(tx, cash).amount).toBe(5000)
  expect(Transaction.effectOn(tx, bank).amount).toBe(0)
})

test('balances from opening plus effects across a mixed history', () => {
  const txs = [
    income('i1', cash, 10000),
    expense(), // cash -500
    transfer(), // cash -2000, bank +2000
  ]
  expect(balance(1000, cash, txs)).toBe(1000 + 10000 - 500 - 2000)
  expect(balance(0, bank, txs)).toBe(2000)
})

test('a transfer moves money without changing the total', () => {
  const tx = transfer()
  const total =
    Transaction.effectOn(tx, cash).amount +
    Transaction.effectOn(tx, bank).amount
  expect(total).toBe(0)
})

test('deleted income and transfers have no effect on any account', () => {
  const deletedIncome = Transaction.remove(income('i2', cash, 700), later)
  const deletedTransfer = Transaction.remove(transfer(), later)
  expect(Transaction.effectOn(deletedIncome, cash).amount).toBe(0)
  expect(Transaction.effectOn(deletedTransfer, cash).amount).toBe(0)
  expect(Transaction.effectOn(deletedTransfer, bank).amount).toBe(0)
  expect(balance(1000, cash, [deletedIncome, deletedTransfer])).toBe(1000)
})

test('updating a deleted transaction fails even with real changes', () => {
  const removed = Transaction.remove(expense(), later)
  expect(
    errorCode(() =>
      Transaction.update(removed, { amount: Money.create(900) }, later),
    ),
  ).toBe('INVALID_TRANSACTION')
})

test('removing twice keeps the original deletion time', () => {
  const once = Transaction.remove(expense(), later)
  const twice = Transaction.remove(
    once,
    Temporal.Instant.from('2030-01-01T00:00:00Z'),
  )
  expect(twice).toBe(once)
  expect(twice.deletedAt?.equals(later)).toBe(true)
  expect(twice.updatedAt.equals(later)).toBe(true)
})

test('non-positive amounts are rejected for every type and on update', () => {
  for (const amount of [0, -1, -500]) {
    expect(
      errorCode(() =>
        Transaction.create(
          {
            type: 'expense',
            id: TransactionId.of('e'),
            accountId: cash,
            amount: Money.create(amount),
            occurredAt,
          },
          now,
        ),
      ),
    ).toBe('INVALID_TRANSACTION')
    expect(
      errorCode(() =>
        Transaction.create(
          {
            type: 'transfer',
            id: TransactionId.of('x'),
            fromAccountId: cash,
            toAccountId: bank,
            amount: Money.create(amount),
            occurredAt,
          },
          now,
        ),
      ),
    ).toBe('INVALID_TRANSACTION')
    expect(
      errorCode(() =>
        Transaction.update(expense(), { amount: Money.create(amount) }, later),
      ),
    ).toBe('INVALID_TRANSACTION')
  }
})

test('same-account transfers are rejected regardless of amount size', () => {
  expect(
    errorCode(() =>
      Transaction.create(
        {
          type: 'transfer',
          id: TransactionId.of('t'),
          fromAccountId: bank,
          toAccountId: bank,
          amount: Money.create(1_000_000),
          occurredAt,
        },
        now,
      ),
    ),
  ).toBe('INVALID_TRANSACTION')
})

const salary = CategoryId.of('salary')
const food = CategoryId.of('food')

test('income and expense keep their categoryId; it is optional', () => {
  const withCategory = Transaction.create(
    {
      type: 'income',
      id: TransactionId.of('c1'),
      accountId: cash,
      categoryId: salary,
      amount: Money.create(100),
      occurredAt,
    },
    now,
  )
  expect(withCategory.type === 'income' && withCategory.categoryId).toBe(salary)
  const plain = expense()
  expect(plain.type === 'expense' ? plain.categoryId : 'wrong').toBeUndefined()
})

test('update sets, changes and clears the category; omitting keeps it', () => {
  const tx = expense()
  const set = Transaction.update(tx, { categoryId: food }, later)
  expect(set.type === 'expense' && set.categoryId).toBe(food)

  const kept = Transaction.update(set, { description: 'dinner' }, later)
  expect(kept.type === 'expense' && kept.categoryId).toBe(food)

  const cleared = Transaction.update(kept, { categoryId: undefined }, later)
  expect(cleared.type === 'expense' && cleared.categoryId).toBeUndefined()
})

test('transfers cannot be given a category', () => {
  expect(
    errorCode(() =>
      Transaction.update(transfer(), { categoryId: food }, later),
    ),
  ).toBe('INVALID_TRANSACTION')
  expect('categoryId' in transfer()).toBe(false)
})

test('changing the category does not change the balance effect', () => {
  const tx = expense()
  const categorized = Transaction.update(tx, { categoryId: food }, later)
  expect(Transaction.effectOn(categorized, cash).amount).toBe(
    Transaction.effectOn(tx, cash).amount,
  )
})

test('restore keeps stored timestamps and re-checks invariants', () => {
  const removed = Transaction.remove(expense(), later)
  expect(Transaction.restore(removed)).toBe(removed)

  const badAmount = { ...expense(), amount: Money.create(0) }
  expect(errorCode(() => Transaction.restore(badAmount))).toBe(
    'INVALID_TRANSACTION',
  )

  const badTransfer = { ...transfer(), toAccountId: cash }
  expect(errorCode(() => Transaction.restore(badTransfer))).toBe(
    'INVALID_TRANSACTION',
  )
})

test('restore keeps every stored timestamp exactly, unlike create or update', () => {
  const removed = Transaction.remove(expense(), later)
  const restored = Transaction.restore(removed)
  expect(restored.createdAt.equals(now)).toBe(true)
  expect(restored.updatedAt.equals(later)).toBe(true)
  expect(restored.deletedAt?.equals(later)).toBe(true)
})

// Deliberately malformed input, which the types would otherwise forbid.
const restore = (value: object) =>
  errorCode(() =>
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    Transaction.restore(value as Transaction),
  )

test('restore rejects malformed stored rows', () => {
  const base = expense()

  expect(restore({ ...base, createdAt: undefined })).toBe('INVALID_TRANSACTION')
  expect(restore({ ...base, updatedAt: '2026-01-10' })).toBe(
    'INVALID_TRANSACTION',
  )
  expect(restore({ ...base, deletedAt: 'later' })).toBe('INVALID_TRANSACTION')
  expect(restore({ ...base, accountId: undefined })).toBe('INVALID_TRANSACTION')
  expect(restore({ ...base, fromAccountId: bank })).toBe('INVALID_TRANSACTION')
  expect(restore({ ...base, type: 'refund' })).toBe('INVALID_TRANSACTION')
  expect(restore({ ...transfer(), categoryId: food })).toBe(
    'INVALID_TRANSACTION',
  )
  expect(restore({ ...transfer(), accountId: cash })).toBe(
    'INVALID_TRANSACTION',
  )
  expect(restore({ ...transfer(), fromAccountId: undefined })).toBe(
    'INVALID_TRANSACTION',
  )
})
