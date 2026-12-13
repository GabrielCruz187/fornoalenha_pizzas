import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { makeId } from '../lib/id'
import { NEXT_STATUS } from '../lib/orderFlow'
import type { NewOrderInput, Order, OrderStatus, PaymentMethod } from '../types'

interface OrdersState {
  orders: Order[]
  nextNumber: number
  createOrder: (input: NewOrderInput) => Order
  markPrinted: (id: string) => void
  markPrintError: (id: string, error?: string) => void
  markConcluded: (id: string) => void
  /** Moves an order one step forward in the kitchen flow (see NEXT_STATUS). */
  advanceStatus: (id: string) => void
  /** Records the payment of a fiado order, and how the customer paid. */
  settleOrder: (id: string, method: PaymentMethod) => void
  assignCourier: (id: string, courier: { id: string; name: string } | null) => void
  /** Replaces the editable data of an order; returns the updated order. */
  updateOrder: (id: string, input: NewOrderInput) => Order | null
  cancelOrder: (id: string, reason?: string) => void
  registerReprint: (id: string) => void
}

function computeTotals(items: NewOrderInput['items'], deliveryFee: number, discount: number) {
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0)
  const total = Math.max(0, subtotal + deliveryFee - discount)
  return { subtotal, total }
}

export const useOrdersStore = create<OrdersState>()(
  persist(
    (set, get) => ({
      orders: [],
      nextNumber: 1,
      createOrder: (input) => {
        const { subtotal, total } = computeTotals(input.items, input.deliveryFee, input.discount)
        const now = new Date().toISOString()
        const order: Order = {
          id: makeId('order'),
          number: get().nextNumber,
          createdAt: now,
          updatedAt: now,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          deliveryType: input.deliveryType,
          address: input.address,
          addressReference: input.addressReference,
          items: input.items,
          paymentMethod: input.paymentMethod,
          changeFor: input.changeFor,
          deliveryFee: input.deliveryFee,
          discount: input.discount,
          notes: input.notes,
          scheduledFor: input.scheduledFor,
          customerNote: input.customerNote,
          onCredit: input.onCredit,
          subtotal,
          total,
          status: 'novo',
          printCount: 0,
        }
        set((state) => ({ orders: [order, ...state.orders], nextNumber: state.nextNumber + 1 }))
        return order
      },
      markPrinted: (id) =>
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === id
              ? {
                  ...o,
                  // Only the first print moves a fresh order to "impresso"; never pull one back from the kitchen flow.
                  status: o.status === 'novo' || o.status === 'erro_impressao' ? ('impresso' as OrderStatus) : o.status,
                  printCount: o.printCount + 1,
                  updatedAt: new Date().toISOString(),
                }
              : o,
          ),
        })),
      markPrintError: (id) =>
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === id ? { ...o, status: 'erro_impressao' as OrderStatus, updatedAt: new Date().toISOString() } : o,
          ),
        })),
      markConcluded: (id) =>
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === id ? { ...o, status: 'concluido' as OrderStatus, updatedAt: new Date().toISOString() } : o,
          ),
        })),
      advanceStatus: (id) =>
        set((state) => ({
          orders: state.orders.map((o) => {
            const next = NEXT_STATUS[o.status]
            return o.id === id && next ? { ...o, status: next, updatedAt: new Date().toISOString() } : o
          }),
        })),
      updateOrder: (id, input) => {
        const current = get().orders.find((o) => o.id === id)
        if (!current) return null
        const { subtotal, total } = computeTotals(input.items, input.deliveryFee, input.discount)
        const updated: Order = {
          ...current,
          ...input,
          subtotal,
          total,
          editCount: (current.editCount ?? 0) + 1,
          // The changed ticket still has to reach the kitchen; orders already being prepared keep their step.
          status:
            current.status === 'impresso' || current.status === 'erro_impressao' ? 'novo' : current.status,
          updatedAt: new Date().toISOString(),
        }
        set((state) => ({ orders: state.orders.map((o) => (o.id === id ? updated : o)) }))
        return updated
      },
      settleOrder: (id, method) =>
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === id
              ? { ...o, paymentMethod: method, paidAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
              : o,
          ),
        })),
      assignCourier: (id, courier) =>
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === id
              ? { ...o, courierId: courier?.id, courierName: courier?.name, updatedAt: new Date().toISOString() }
              : o,
          ),
        })),
      cancelOrder: (id, reason) =>
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === id
              ? { ...o, status: 'cancelado' as OrderStatus, cancelReason: reason, updatedAt: new Date().toISOString() }
              : o,
          ),
        })),
      registerReprint: (id) =>
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === id
              ? {
                  ...o,
                  printCount: o.printCount + 1,
                  status: o.status === 'erro_impressao' || o.status === 'novo' ? ('impresso' as OrderStatus) : o.status,
                  updatedAt: new Date().toISOString(),
                }
              : o,
          ),
        })),
    }),
    { name: 'forno-orders' },
  ),
)
