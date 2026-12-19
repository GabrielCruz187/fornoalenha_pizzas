import { Bike, Plus, Printer, Trash2, UserRound } from 'lucide-react'
import { motion } from 'framer-motion'
import { useMemo, useState } from 'react'
import { PageHeader } from '../components/layout/PageHeader'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { StatusBadge } from '../components/ui/StatusBadge'
import { TextField } from '../components/ui/FormControls'
import { CourierSelect } from '../components/delivery/CourierSelect'
import { useCouriersStore } from '../store/useCouriersStore'
import { useOrdersStore } from '../store/useOrdersStore'
import { usePrintStore } from '../store/usePrintStore'
import { formatCurrency, isSameDay, orderNumberLabel } from '../lib/format'
import type { Order } from '../types'

function DeliveryRow({ order }: { order: Order }) {
  const done = order.status === 'concluido'
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2.5 text-sm">
      <span className="font-display font-semibold text-cream">{orderNumberLabel(order.number)}</span>
      <StatusBadge status={order.status} />
      <span className={done ? 'min-w-0 flex-1 truncate text-muted-dim' : 'min-w-0 flex-1 truncate text-cream-dim'}>
        {order.customerName} · {order.address}
      </span>
      <span className="text-xs font-medium text-gold-400">{formatCurrency(order.deliveryFee)}</span>
      <CourierSelect order={order} />
    </li>
  )
}

export function DeliveriesPage() {
  const orders = useOrdersStore((s) => s.orders)
  const couriers = useCouriersStore((s) => s.couriers)
  const addCourier = useCouriersStore((s) => s.addCourier)
  const removeCourier = useCouriersStore((s) => s.removeCourier)
  const requestRoutePrint = usePrintStore((s) => s.requestRoutePrint)

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')

  // Today's delivery orders, oldest first so routes follow the order they were taken.
  const deliveries = useMemo(() => {
    const today = new Date().toISOString()
    return orders
      .filter((o) => o.deliveryType === 'entrega' && o.status !== 'cancelado' && isSameDay(o.createdAt, today))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  }, [orders])

  const unassigned = deliveries.filter((o) => !o.courierId)

  const handleAdd = () => {
    if (!name.trim()) return
    addCourier(name.trim(), phone.trim() || undefined)
    setName('')
    setPhone('')
  }

  return (
    <div>
      <PageHeader title="Entregas" subtitle="Entregadores, rotas e taxas do dia" />

      <section className="mb-6 rounded-xl border border-gold-700/40 bg-surface-raised p-4">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-cream">
          <UserRound size={16} className="text-gold-400" />
          Entregadores
        </h2>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            handleAdd()
          }}
        >
          <div className="min-w-[180px] flex-1">
            <TextField label="Nome" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome do entregador" />
          </div>
          <div className="min-w-[160px] flex-1">
            <TextField
              label="Telefone (opcional)"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(00) 00000-0000"
            />
          </div>
          <Button type="submit" icon={<Plus size={15} />} disabled={!name.trim()}>
            Adicionar
          </Button>
        </form>
      </section>

      {couriers.length === 0 && deliveries.length === 0 ? (
        <EmptyState
          icon={Bike}
          title="Nenhuma entrega hoje"
          description="Cadastre os entregadores acima. Os pedidos de entrega do dia aparecem aqui para você atribuir cada um."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {unassigned.length > 0 && (
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-ember-400/40 bg-surface p-4"
            >
              <h2 className="text-sm font-semibold text-cream">
                Sem entregador{' '}
                <span className="rounded-full bg-surface-raised px-2 py-0.5 text-xs font-medium text-muted">
                  {unassigned.length}
                </span>
              </h2>
              <ul className="mt-1 divide-y divide-border">
                {unassigned.map((o) => (
                  <DeliveryRow key={o.id} order={o} />
                ))}
              </ul>
            </motion.section>
          )}

          {couriers.map((courier, index) => {
            const mine = deliveries.filter((o) => o.courierId === courier.id)
            const pending = mine.filter((o) => o.status !== 'concluido')
            const feeTotal = mine.reduce((sum, o) => sum + o.deliveryFee, 0)
            return (
              <motion.section
                key={courier.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * (index + 1), duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-xl border border-border bg-surface p-4"
              >
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-base font-semibold text-cream">{courier.name}</h2>
                    <p className="text-xs text-muted">
                      {mine.length} {mine.length === 1 ? 'entrega' : 'entregas'} hoje · taxas{' '}
                      <span className="font-medium text-gold-400">{formatCurrency(feeTotal)}</span>
                      {courier.phone && ` · ${courier.phone}`}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Printer size={14} />}
                    disabled={pending.length === 0}
                    onClick={() => requestRoutePrint(courier.name, pending)}
                  >
                    Imprimir rota{pending.length > 0 && ` (${pending.length})`}
                  </Button>
                  <button
                    onClick={() => removeCourier(courier.id)}
                    aria-label={`Remover ${courier.name}`}
                    className="rounded-md p-1.5 text-muted hover:bg-status-error-bg hover:text-status-error"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                {mine.length > 0 ? (
                  <ul className="mt-2 divide-y divide-border">
                    {mine.map((o) => (
                      <DeliveryRow key={o.id} order={o} />
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-muted-dim">Nenhuma entrega atribuída hoje.</p>
                )}
              </motion.section>
            )
          })}
        </div>
      )}
    </div>
  )
}
