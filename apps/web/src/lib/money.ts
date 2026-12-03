// Pure and browser-safe: rupees are typed as text and converted to integer
// paise only at the server boundary.

const RUPEES = /^\d+(\.\d{1,2})?$/

/** "250" -> 25000, "250.5" -> 25050. Throws on anything else. */
export function parseRupees(input: string): number {
  const value = input.trim()
  if (!RUPEES.test(value)) {
    throw new Error('Enter an amount such as 250 or 250.50')
  }
  const [whole = '0', fraction = ''] = value.split('.')
  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  if (!Number.isSafeInteger(paise)) throw new Error('That amount is too large')
  return paise
}

/** 25050 -> "250.50", for filling an input. */
export function paiseToRupees(paise: number): string {
  const whole = Math.trunc(paise / 100)
  const fraction = String(paise % 100).padStart(2, '0')
  return `${whole}.${fraction}`
}

/** Like parseRupees, but allows a leading minus: "-1500" -> -150000. For opening balances. */
export function parseSignedRupees(input: string): number {
  const value = input.trim()
  return value.startsWith('-')
    ? -parseRupees(value.slice(1))
    : parseRupees(value)
}
