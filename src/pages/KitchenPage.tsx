import { AnimatePresence, LayoutGroup, motion } from 'framer-motion'
import { Bike, CalendarClock, ChefHat, Clock, Flame, PackageCheck, Store } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { PageHeader } from '../components/layout/PageHeader'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useOrdersStore } from '../store/useOrdersStore'
import { orderNumberLabel } from '../lib/format'
import { ACTIVE_STATUSES, LATE_AFTER_MIN, VERY_LATE_AFTER_MIN, advanceLabel } from '../lib/orderFlow'
import { cn } from '../lib/cn'
import { formatSchedule, isWaitingForSchedule, kitchenStartTime } from '../lib/schedule'
import type { Order, OrderStatus } from '../types'

const MAX_AGE_MS = 24 * 60 * 60_000

interface Column {
  id: string
  title: string
  icon: typeof Flame
  statuses: OrderStatus[]
}

const COLUMNS: Column[] = [
  { id: 'todo', title: 'A fazer', icon: ChefHat, statuses: ['novo', 'impresso', 'erro_impressao'] },
  { id: 'doing', title: 'Preparando', icon: Flame, statuses: ['preparando'] },
  { id: 'done', title: 'Prontos', icon: PackageCheck, statuses: ['pronto'] },
]

function minutesSince(ms: number, now: number): number {
  return Math.max(0, Math.floor((now - ms) / 60_000))
}

function OrderCard({ order, now }: { order: Order; now: number }) {
  const advance = useOrdersStore((s) => s.advanceStatus)
  // Scheduled orders are timed from when they became due, not from when they were taken.
  const minutes = minutesSince(kitchenStartTime(order), now)
  const label = advanceLabel(order)
  const waiting = order.status !== 'pronto'
  const late = waiting && minutes >= LATE_AFTER_MIN
  const veryLate = waiting && minutes >= VERY_LATE_AFTER_MIN
  const DeliveryIcon = order.deliveryType === 'entrega' ? Bike : Store

  return (
    <motion.article
      layout
      layoutId={order.id}
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.15 } }}
      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
      className={cn(
        'flex flex-col gap-2 rounded-xl border bg-surface p-3',
        veryLate ? 'late-pulse border-status-error/60' : late ? 'border-ember-400/60' : 'border-border',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-lg font-semibold text-cream">{orderNumberLabel(order.number)}</span>
        <span
          className={cn(
            'flex items-center gap-1 text-xs font-medium',
            veryLate ? 'text-status-error' : late ? 'text-ember-400' : 'text-muted',
          )}
        >
          <Clock size={12} />
          {minutes} min
          {veryLate && <span className="sr-only"> (muito atrasado)</span>}
          {late && !veryLate && <span className="sr-only"> (atrasado)</span>}
        </span>
      </div>

      {order.scheduledFor && (
        <p className="flex items-center gap-1.5 text-xs font-semibold text-gold-300">
          <CalendarClock size={13} />
         Pedidos agendado para {formatSchedule(order.scheduledFor, new Date(now))}
        </p>
      )}
      <div className="flex items-center gap-1.5 text-xs text-cream-dim">
        <DeliveryIcon size={13} className="text-gold-400" />
        <span className="truncate">{order.customerName}</span>
        <span className="text-muted">· {order.deliveryType === 'entrega' ? 'Entrega' : 'Retirada'}</span>
      </div>

      <ul className="flex flex-col gap-0.5 border-t border-border pt-2 text-sm text-cream">
        {order.items.map((item) => (
          <li key={item.id}>
            <span className="font-medium">
              {item.quantity}x {item.name}
            </span>
            <span className="block text-xs text-muted">
              {[item.size && item.size, item.border && '+ borda', item.variantLabel, item.notes && `Obs: ${item.notes}`]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </li>
        ))}
      </ul>
      {order.customerNote && <p className="text-xs font-medium text-ember-300">Cliente: {order.customerNote}</p>}
      {order.notes && <p className="text-xs font-medium text-ember-300">Obs do pedido: {order.notes}</p>}

      <div className="flex items-center justify-between gap-2 pt-1">
        {(order.status === 'erro_impressao' || order.status === 'novo') && <StatusBadge status={order.status} />}
        {label && (
          <Button size="sm" className="ml-auto" onClick={() => advance(order.id)}>
            {label}
          </Button>
        )}
      </div>
    </motion.article>
  )
}

export function KitchenPage() {
  const orders = useOrdersStore((s) => s.orders)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])

  // Oldest first: the order that has been waiting the longest sits on top.
  const inProgress = useMemo(
    () =>
      orders
        .filter((o) => ACTIVE_STATUSES.includes(o.status) && now - kitchenStartTime(o) <= MAX_AGE_MS)
        .sort((a, b) => kitchenStartTime(a) - kitchenStartTime(b)),
    [orders, now],
  )
  // Scheduled orders that aren't due yet wait in their own list until 40 min before their time.
  const scheduled = useMemo(() => inProgress.filter((o) => isWaitingForSchedule(o, now)), [inProgress, now])
  const active = useMemo(() => inProgress.filter((o) => !isWaitingForSchedule(o, now)), [inProgress, now])
  const advance = useOrdersStore((s) => s.advanceStatus)

  return (
    <div>
      <PageHeader title="Cozinha" subtitle="Acompanhe o preparo dos pedidos em andamento" />

      {active.length === 0 && scheduled.length === 0 ? (
        <EmptyState
          icon={ChefHat}
          title="Nenhum pedido em andamento"
          description="Quando um pedido for lançado, ele aparece aqui para a cozinha acompanhar."
        />
      ) : (
        <LayoutGroup>
          {scheduled.length > 0 && (
            <section aria-label="Agendados" className="mb-4 rounded-xl border border-gold-700/40 bg-surface-raised p-3">
              <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-cream">
                <CalendarClock size={15} className="text-gold-400" />
                pedidos agendados
                <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-medium text-muted">
                  {scheduled.length}
                </span>
              </h2>
              <ul className="flex flex-col divide-y divide-border">
                {scheduled.map((order) => (
                  <li key={order.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm">
                    <span className="font-display font-semibold text-cream">{orderNumberLabel(order.number)}</span>
                    <span className="font-semibold text-gold-300">
                      {order.scheduledFor && formatSchedule(order.scheduledFor, new Date(now))}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-muted">
                      {order.customerName} · {order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                    </span>
                    <Button size="sm" variant="secondary" onClick={() => advance(order.id)}>
                      Iniciar agora:
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {COLUMNS.map(({ id, title, icon: Icon, statuses }) => {
              const items = active.filter((o) => statuses.includes(o.status))
              return (
                <section key={id} aria-label={title} className="rounded-xl border border-border bg-bg-soft p-3">
                  <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-cream">
                    <Icon size={15} className="text-gold-400" />
                    {title}
                    <span className="rounded-full bg-surface-raised px-2 py-0.5 text-xs font-medium text-muted">
                      {items.length}
                    </span>
                  </h2>
                  <div className="flex flex-col gap-3">
                    <AnimatePresence initial={false}>
                      {items.map((order) => (
                        <OrderCard key={order.id} order={order} now={now} />
                      ))}
                    </AnimatePresence>
                    {items.length === 0 && <p className="py-6 text-center text-xs text-muted-dim">Vazio</p>}
                  </div>
                </section>
              )
            })}
          </div>
        </LayoutGroup>
      )}
    </div>
  )
}
