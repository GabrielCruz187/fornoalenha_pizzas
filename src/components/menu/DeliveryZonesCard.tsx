import { useState } from 'react'
import { motion } from 'framer-motion'
import { Bike, Plus, Trash2 } from 'lucide-react'
import { useDeliveryZonesStore } from '../../store/useDeliveryZonesStore'
import { useToastStore } from '../../store/useToastStore'
import { TextField } from '../ui/FormControls'
import { Button } from '../ui/Button'
import { parseMoney } from '../../lib/parseMoney'

export function DeliveryZonesCard() {
  const zones = useDeliveryZonesStore((s) => s.zones)
  const addZone = useDeliveryZonesStore((s) => s.addZone)
  const updateZoneFee = useDeliveryZonesStore((s) => s.updateZoneFee)
  const removeZone = useDeliveryZonesStore((s) => s.removeZone)
  const push = useToastStore((s) => s.push)

  const [name, setName] = useState('')
  const [fee, setFee] = useState('')

  const handleAdd = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    if (zones.some((z) => z.name.toLowerCase() === trimmed.toLowerCase())) {
      push({ variant: 'error', message: 'Esse bairro já está cadastrado' })
      return
    }
    addZone(trimmed, parseMoney(fee))
    setName('')
    setFee('')
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="mb-6 rounded-xl border border-gold-700/40 bg-surface-raised p-4"
    >
      <div className="mb-3 flex items-center gap-2">
        <Bike size={16} className="text-gold-400" />
        <h2 className="text-sm font-semibold text-cream">Taxa de entrega por bairro</h2>
      </div>
      <p className="mb-3 text-xs text-muted">Ao escolher o bairro no pedido, a taxa é preenchida automaticamente.</p>

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          handleAdd()
        }}
      >
        <div className="min-w-[180px] flex-1">
          <TextField label="Bairro" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome do bairro" />
        </div>
        <div className="w-32">
          <TextField label="Taxa" inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value)} placeholder="0,00" />
        </div>
        <Button type="submit" size="md" icon={<Plus size={15} />} disabled={!name.trim()}>
          Adicionar
        </Button>
      </form>

      {zones.length > 0 && (
        <ul className="mt-4 divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
          {zones.map((zone) => (
            <li key={zone.id} className="flex items-center gap-3 px-3 py-2 text-sm">
              <span className="flex-1 text-cream">{zone.name}</span>
              <span className="text-xs text-muted">R$</span>
              <input
                aria-label={`Taxa de ${zone.name}`}
                inputMode="decimal"
                defaultValue={String(zone.fee).replace('.', ',')}
                onBlur={(e) => {
                  const value = parseMoney(e.target.value)
                  updateZoneFee(zone.id, value)
                  e.target.value = String(value).replace('.', ',')
                }}
                className="w-24 rounded-md border border-border bg-bg-soft px-2 py-1 text-right text-sm text-gold-400 focus:border-gold-500/70 focus:outline-none"
              />
              <button
                onClick={() => removeZone(zone.id)}
                aria-label={`Remover ${zone.name}`}
                className="rounded-md p-1.5 text-muted hover:bg-status-error-bg hover:text-status-error"
              >
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </motion.div>
  )
}
