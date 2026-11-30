import { DomainError } from '../errors'

export type Currency = 'INR' | 'USD' | 'EUR'

/** `amount` is in minor units (e.g. paise, cents), always a safe integer. */
export type Money = Readonly<{
  amount: number
  currency: Currency
}>

function assertSameCurrency(a: Money, b: Money): void {
  if (a.currency !== b.currency) {
    throw new DomainError(
      'CURRENCY_MISMATCH',
      `Cannot combine ${a.currency} with ${b.currency}`,
    )
  }
}

export const Money = {
  create(amount: number, currency: Currency): Money {
    if (!Number.isSafeInteger(amount)) {
      throw new DomainError(
        'INVALID_MONEY',
        'Money amount must be a safe integer',
      )
    }

    return { amount, currency }
  },

  add(a: Money, b: Money): Money {
    assertSameCurrency(a, b)
    return Money.create(a.amount + b.amount, a.currency)
  },

  subtract(a: Money, b: Money): Money {
    assertSameCurrency(a, b)
    return Money.create(a.amount - b.amount, a.currency)
  },

  isPositive(money: Money): boolean {
    return money.amount > 0
  },
}
