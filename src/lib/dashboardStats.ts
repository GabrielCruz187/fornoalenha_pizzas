import type { Order, PaymentMethod } from '../types'
import { PAYMENT_LABELS } from '../types'

export function computeKpis(orders: Order[]) {
  const valid = orders.filter((o) => o.status !== 'cancelado')
  const revenue = valid.reduce((sum, o) => sum + o.total, 0)
  const cancelled = orders.length - valid.length
  return {
    totalOrders: valid.length,
    revenue,
    averageTicket: valid.length ? revenue / valid.length : 0,
    cancelled,
  }
}

export function computePaymentBreakdown(orders: Order[]) {
  const valid = orders.filter((o) => o.status !== 'cancelado')
  const byMethod = new Map<PaymentMethod, { total: number; count: number }>()
  for (const method of Object.keys(PAYMENT_LABELS) as PaymentMethod[]) {
    byMethod.set(method, { total: 0, count: 0 })
  }
  for (const order of valid) {
    const entry = byMethod.get(order.paymentMethod)!
    entry.total += order.total
    entry.count += 1
  }
  return Array.from(byMethod.entries()).map(([method, data]) => ({
    method,
    label: PAYMENT_LABELS[method],
    ...data,
  }))
}

export function computeTopProducts(orders: Order[], limit = 8) {
  const valid = orders.filter((o) => o.status !== 'cancelado')
  const byName = new Map<string, number>()
  for (const order of valid) {
    for (const item of order.items) {
      byName.set(item.name, (byName.get(item.name) ?? 0) + item.quantity)
    }
  }
  return Array.from(byName.entries())
    .map(([name, quantity]) => ({ name, quantity }))
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, limit)
}

export interface CashClosingData {
  dateLabel: string
  totalOrders: number
  cancelledOrders: number
  revenue: number
  payments: { label: string; total: number; count: number }[]
  /** Fiado still unpaid, from all days. */
  receivable?: { count: number; total: number }
  /** Cash drawer section; omitted when nothing was recorded for the day. */
  cash?: {
    opening: number
    cashSales: number
    withdrawals: { description: string; amount: number }[]
    expected: number
    counted?: number
    difference?: number
  }
}

export function computeOrdersPerDay(orders: Order[], days: number) {
  const valid = orders.filter((o) => o.status !== 'cancelado')
  const now = new Date()
  const buckets: { date: string; label: string; count: number; revenue: number }[] = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
    buckets.push({
      date: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      count: 0,
      revenue: 0,
    })
  }
  const byDate = new Map(buckets.map((b) => [b.date, b]))
  for (const order of valid) {
    const key = new Date(order.createdAt).toISOString().slice(0, 10)
    const bucket = byDate.get(key)
    if (bucket) {
      bucket.count += 1
      bucket.revenue += order.total
    }
  }
  return buckets
}

export const WEEKDAY_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

export interface Heatmap {
  /** counts[weekday][hour], weekday 0 = Monday. */
  counts: number[][]
  max: number
  total: number
  /** First and last hour shown (inclusive), trimmed to when orders actually happen. */
  hours: [number, number]
  peak: { weekday: number; hour: number; count: number } | null
}

export function computeHeatmap(orders: Order[]): Heatmap {
  const counts = Array.from({ length: 7 }, () => new Array<number>(24).fill(0))
  let total = 0
  for (const order of orders) {
    if (order.status === 'cancelado') continue
    const created = new Date(order.createdAt)
    counts[(created.getDay() + 6) % 7][created.getHours()] += 1
    total += 1
  }

  let max = 0
  let peak: Heatmap['peak'] = null
  let minHour = 24
  let maxHour = -1
  counts.forEach((row, weekday) =>
    row.forEach((count, hour) => {
      if (count === 0) return
      minHour = Math.min(minHour, hour)
      maxHour = Math.max(maxHour, hour)
      if (count > max) {
        max = count
        peak = { weekday, hour, count }
      }
    }),
  )

  // Evening default so an empty heatmap still looks like a pizzeria's opening hours.
  const hours: [number, number] = total === 0 ? [18, 23] : [minHour, maxHour]
  return { counts, max, total, hours, peak }
}
