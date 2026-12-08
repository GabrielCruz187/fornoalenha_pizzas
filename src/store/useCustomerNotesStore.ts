import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface CustomerNotesState {
  /** Fixed notes about a customer ("sem cebola", "portão azul"), keyed by phoneKey(). */
  notes: Record<string, string>
  setNote: (phoneKey: string, note: string) => void
}

export const useCustomerNotesStore = create<CustomerNotesState>()(
  persist(
    (set) => ({
      notes: {},
      setNote: (key, note) =>
        set((state) => {
          const { [key]: _removed, ...rest } = state.notes
          return { notes: note.trim() ? { ...rest, [key]: note } : rest }
        }),
    }),
    { name: 'forno-customer-notes' },
  ),
)
