import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { makeId } from '../lib/id'

export interface Withdrawal {
  id: string
  description: string
  amount: number
  at: string
}

/** Cash drawer data for one day, keyed by "YYYY-MM-DD" in the store. */
export interface CashDay {
  openingFloat: number
  countedCash?: number
  withdrawals: Withdrawal[]
}

export const EMPTY_CASH_DAY: CashDay = { openingFloat: 0, withdrawals: [] }

interface CashState {
  days: Record<string, CashDay>
  setOpeningFloat: (date: string, value: number) => void
  setCountedCash: (date: string, value: number | undefined) => void
  addWithdrawal: (date: string, description: string, amount: number) => void
  removeWithdrawal: (date: string, id: string) => void
}

function patchDay(days: CashState['days'], date: string, patch: (day: CashDay) => CashDay) {
  return { ...days, [date]: patch(days[date] ?? EMPTY_CASH_DAY) }
}

export const useCashStore = create<CashState>()(
  persist(
    (set) => ({
      days: {},
      setOpeningFloat: (date, value) =>
        set((s) => ({ days: patchDay(s.days, date, (d) => ({ ...d, openingFloat: value })) })),
      setCountedCash: (date, value) =>
        set((s) => ({ days: patchDay(s.days, date, (d) => ({ ...d, countedCash: value })) })),
      addWithdrawal: (date, description, amount) =>
        set((s) => ({
          days: patchDay(s.days, date, (d) => ({
            ...d,
            withdrawals: [...d.withdrawals, { id: makeId('wd'), description, amount, at: new Date().toISOString() }],
          })),
        })),
      removeWithdrawal: (date, id) =>
        set((s) => ({
          days: patchDay(s.days, date, (d) => ({ ...d, withdrawals: d.withdrawals.filter((w) => w.id !== id) })),
        })),
    }),
    { name: 'forno-cash' },
  ),
)
