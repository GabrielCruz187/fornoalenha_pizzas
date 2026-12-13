import type { Order } from '../types'

/** Sold on credit ("fiado") and not paid yet. Cancelled orders are never owed. */
export function isUnpaid(order: Order): boolean {
  return !!order.onCredit && !order.paidAt && order.status !== 'cancelado'
}

/** When the money actually came in: at sale time, or when a fiado was settled. */
export function receivedAt(order: Order): string | undefined {
  return order.onCredit ? order.paidAt : order.createdAt
}

export function dayKey(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
