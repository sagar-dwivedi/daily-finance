/** Income and spending over some rows; transfers move money, so they don't count. */
export function monthTotals(
  rows: readonly { type: string; amount: number }[],
): { income: number; expense: number } {
  let income = 0
  let expense = 0
  for (const row of rows) {
    if (row.type === 'income') income += row.amount
    else if (row.type === 'expense') expense += row.amount
  }
  return { income, expense }
}
