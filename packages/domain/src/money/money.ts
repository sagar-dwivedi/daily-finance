import { DomainError } from '../shared/errors'

/**
 * Indian rupees in paise (minor units), always a safe integer.
 * Single currency by design; add a currency field only if multi-currency
 * support is ever needed.
 */
export type Money = Readonly<{ amount: number }>

export const Money = {
  create(amount: number): Money {
    if (!Number.isSafeInteger(amount)) {
      throw new DomainError(
        'INVALID_MONEY',
        'Money amount must be a safe integer',
      )
    }

    return { amount }
  },

  add(a: Money, b: Money): Money {
    return Money.create(a.amount + b.amount)
  },

  subtract(a: Money, b: Money): Money {
    return Money.create(a.amount - b.amount)
  },

  isPositive(money: Money): boolean {
    return money.amount > 0
  },
}
