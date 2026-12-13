import { CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { SelectField } from '../ui/FormControls'
import { useOrdersStore } from '../../store/useOrdersStore'
import { useToastStore } from '../../store/useToastStore'
import { formatCurrency, orderNumberLabel } from '../../lib/format'
import { PAYMENT_LABELS, type Order, type PaymentMethod } from '../../types'

/** Marks a fiado order as paid, recording how the customer paid. */
export function SettlePaymentModal({ order, onClose }: { order: Order | null; onClose: () => void }) {
  const settleOrder = useOrdersStore((s) => s.settleOrder)
  const push = useToastStore((s) => s.push)
  const [method, setMethod] = useState<PaymentMethod | null>(null)

  if (!order) return null
  const chosen = method ?? order.paymentMethod

  const handleConfirm = () => {
    settleOrder(order.id, chosen)
    push({
      variant: 'success',
      message: `Pagamento do pedido ${orderNumberLabel(order.number)} recebido`,
      description: `${formatCurrency(order.total)} · ${PAYMENT_LABELS[chosen]}`,
    })
    setMethod(null)
    onClose()
  }

  return (
    <Modal
      open
      onClose={() => {
        setMethod(null)
        onClose()
      }}
      title={`Dar baixa · ${orderNumberLabel(order.number)}`}
      description={`${order.customerName} · ${formatCurrency(order.total)}`}
      maxWidth="max-w-sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button icon={<CheckCircle2 size={15} />} onClick={handleConfirm}>
            Confirmar recebimento
          </Button>
        </>
      }
    >
      <SelectField
        label="Como o cliente pagou?"
        value={chosen}
        onChange={(e) => setMethod(e.target.value as PaymentMethod)}
      >
        {(Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((m) => (
          <option key={m} value={m}>
            {PAYMENT_LABELS[m]}
          </option>
        ))}
      </SelectField>
    </Modal>
  )
}
