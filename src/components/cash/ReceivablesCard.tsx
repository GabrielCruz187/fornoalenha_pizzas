import { HandCoins } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '../ui/Button'
import { SettlePaymentModal } from './SettlePaymentModal'
import { useOrdersStore } from '../../store/useOrdersStore'
import { formatCurrency, formatDate, orderNumberLabel } from '../../lib/format'
import { isUnpaid } from '../../lib/receivables'
import type { Order } from '../../types'

/** All fiado orders still unpaid, from any day, oldest first. */
export function ReceivablesCard() {
  const orders = useOrdersStore((s) => s.orders)
  const [settling, setSettling] = useState<Order | null>(null)

  const unpaid = useMemo(
    () => orders.filter(isUnpaid).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [orders],
  )
  const total = unpaid.reduce((sum, o) => sum + o.total, 0)

  if (unpaid.length === 0) return null

  return (
    <section aria-label="A receber" className="mb-6 rounded-xl border border-ember-400/40 bg-surface p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-cream">
          <HandCoins size={16} className="text-ember-400" />
          A receber (fiado)
          <span className="rounded-full bg-surface-raised px-2 py-0.5 text-xs font-medium text-muted">
            {unpaid.length}
          </span>
        </h2>
        <span className="font-display text-lg font-semibold text-ember-400">{formatCurrency(total)}</span>
      </div>
      <ul className="divide-y divide-border">
        {unpaid.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm">
            <span className="font-display font-semibold text-cream">{orderNumberLabel(o.number)}</span>
            <span className="min-w-0 flex-1 truncate text-cream-dim">
              {o.customerName}
              {o.customerPhone && <span className="text-muted"> · {o.customerPhone}</span>}
            </span>
            <span className="text-xs text-muted">{formatDate(o.createdAt)}</span>
            <span className="font-medium text-gold-400">{formatCurrency(o.total)}</span>
            <Button size="sm" variant="secondary" onClick={() => setSettling(o)}>
              Dar baixa
            </Button>
          </li>
        ))}
      </ul>
      <SettlePaymentModal order={settling} onClose={() => setSettling(null)} />
    </section>
  )
}
