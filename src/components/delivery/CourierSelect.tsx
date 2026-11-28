import { useCouriersStore } from '../../store/useCouriersStore'
import { useOrdersStore } from '../../store/useOrdersStore'
import { cn } from '../../lib/cn'
import type { Order } from '../../types'

/** Assigns (or clears) the courier of a delivery order. */
export function CourierSelect({ order, className }: { order: Order; className?: string }) {
  const couriers = useCouriersStore((s) => s.couriers)
  const assignCourier = useOrdersStore((s) => s.assignCourier)

  // A removed courier still shows on past orders, so keep their name as an option.
  const hasOrphan = order.courierId && !couriers.some((c) => c.id === order.courierId)

  return (
    <select
      aria-label={`Entregador do pedido ${order.number}`}
      value={order.courierId ?? ''}
      onChange={(e) => {
        const courier = couriers.find((c) => c.id === e.target.value)
        assignCourier(order.id, courier ? { id: courier.id, name: courier.name } : null)
      }}
      className={cn(
        'cursor-pointer rounded-lg border border-border bg-bg-soft px-2.5 py-1.5 text-sm text-cream',
        'focus:border-gold-500/70 focus:outline-none focus:ring-1 focus:ring-gold-500/40',
        className,
      )}
    >
      <option value="">Sem entregador</option>
      {hasOrphan && <option value={order.courierId}>{order.courierName} (removido)</option>}
      {couriers.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </select>
  )
}
