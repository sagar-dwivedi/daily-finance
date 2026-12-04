// Browser-safe formatting only. Date work that needs Temporal lives in
// server code, because browsers don't all provide Temporal yet.

/** How this app writes numbers and dates: Indian English, so 04/12/2026 is 4 December. */
export const LOCALE = 'en-IN'

const rupees = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'INR',
})

/** Formats integer paise as rupees, e.g. 123456 -> ₹1,234.56 */
export function formatPaise(paise: number): string {
  return rupees.format(paise / 100)
}
