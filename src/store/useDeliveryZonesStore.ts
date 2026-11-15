import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { makeId } from '../lib/id'

export interface DeliveryZone {
  id: string
  name: string
  fee: number
}

interface DeliveryZonesState {
  zones: DeliveryZone[]
  addZone: (name: string, fee: number) => void
  updateZoneFee: (id: string, fee: number) => void
  removeZone: (id: string) => void
}

const byName = (a: DeliveryZone, b: DeliveryZone) => a.name.localeCompare(b.name, 'pt-BR')

export const useDeliveryZonesStore = create<DeliveryZonesState>()(
  persist(
    (set) => ({
      zones: [],
      addZone: (name, fee) =>
        set((state) => ({ zones: [...state.zones, { id: makeId('zone'), name, fee }].sort(byName) })),
      updateZoneFee: (id, fee) =>
        set((state) => ({ zones: state.zones.map((z) => (z.id === id ? { ...z, fee } : z)) })),
      removeZone: (id) => set((state) => ({ zones: state.zones.filter((z) => z.id !== id) })),
    }),
    { name: 'forno-delivery-zones' },
  ),
)
