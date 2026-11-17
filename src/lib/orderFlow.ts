import type { Order, OrderStatus } from '../types'

/** Kitchen flow: what an order becomes when the cook taps the main button. */
export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  novo: 'preparando',
  impresso: 'preparando',
  erro_impressao: 'preparando',
  preparando: 'pronto',
  pronto: 'concluido',
}

export function advanceLabel(order: Order): string | null {
  switch (order.status) {
    case 'novo':
    case 'impresso':
    case 'erro_impressao':
      return 'Iniciar preparo'
    case 'preparando':
      return 'Marcar pronto'
    case 'pronto':
      return order.deliveryType === 'entrega' ? 'Saiu para entrega' : 'Entregue ao cliente'
    default:
      return null
  }
}

/** Statuses of orders the kitchen is still working on (shown on the board). */
export const ACTIVE_STATUSES: OrderStatus[] = ['novo', 'impresso', 'erro_impressao', 'preparando', 'pronto']

export const LATE_AFTER_MIN = 20
export const VERY_LATE_AFTER_MIN = 35
