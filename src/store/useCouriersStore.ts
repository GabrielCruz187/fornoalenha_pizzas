import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { makeId } from '../lib/id'

export interface Courier {
  id: string
  name: string
  phone?: string
}

interface CouriersState {
  couriers: Courier[]
  addCourier: (name: string, phone?: string) => void
  removeCourier: (id: string) => void
}

export const useCouriersStore = create<CouriersState>()(
  persist(
    (set) => ({
      couriers: [],
      addCourier: (name, phone) =>
        set((state) => ({
          couriers: [...state.couriers, { id: makeId('courier'), name, phone }].sort((a, b) =>
            a.name.localeCompare(b.name, 'pt-BR'),
          ),
        })),
      removeCourier: (id) => set((state) => ({ couriers: state.couriers.filter((c) => c.id !== id) })),
    }),
    { name: 'forno-couriers' },
  ),
)
