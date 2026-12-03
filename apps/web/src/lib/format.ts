// Browser-safe formatting only. Date work that needs Temporal lives in
// server code, because browsers don't all provide Temporal yet.

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
})

/** Formats integer paise as rupees, e.g. 123456 -> ₹1,234.56 */
export function formatPaise(paise: number): string {
  return rupees.format(paise / 100)
}
