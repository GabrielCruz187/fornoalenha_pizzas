import type { CashDay } from '../store/useCashStore'

export interface CashDrawerSummary {
  opening: number
  cashSales: number
  withdrawalsTotal: number
  /** What should be physically in the drawer: opening float + cash sales - withdrawals. */
  expected: number
  counted?: number
  /** counted - expected: positive = surplus, negative = shortage. */
  difference?: number
}

export function computeCashDrawer(day: CashDay, cashSales: number): CashDrawerSummary {
  const withdrawalsTotal = day.withdrawals.reduce((sum, w) => sum + w.amount, 0)
  const expected = day.openingFloat + cashSales - withdrawalsTotal
  return {
    opening: day.openingFloat,
    cashSales,
    withdrawalsTotal,
    expected,
    counted: day.countedCash,
    difference: day.countedCash === undefined ? undefined : day.countedCash - expected,
  }
}
