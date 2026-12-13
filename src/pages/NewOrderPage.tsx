import { Pencil, Printer, X } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { type ReactNode, useEffect, useMemo, useState } from 'react'
import { PageHeader } from '../components/layout/PageHeader'
import { ProductPicker } from '../components/order/ProductPicker'
import { PizzaConfigModal } from '../components/order/PizzaConfigModal'
import { VariantConfigModal } from '../components/order/VariantConfigModal'
import { CartPanel } from '../components/order/CartPanel'
import { CustomerFields } from '../components/order/CustomerFields'
import { PaymentFields } from '../components/order/PaymentFields'
import { Button } from '../components/ui/Button'
import { buildFixedItem, repriceItem } from '../lib/cart'
import { parseMoney } from '../lib/parseMoney'
import { findCustomerByPhone, phoneKey } from '../lib/customers'
import { useCustomerNotesStore } from '../store/useCustomerNotesStore'
import { formatSchedule, resolveSchedule, toTimeInput } from '../lib/schedule'
import { formatCurrency, orderNumberLabel } from '../lib/format'
import { useOrdersStore } from '../store/useOrdersStore'
import { useProductsStore } from '../store/useProductsStore'
import { usePrintStore } from '../store/usePrintStore'
import { useToastStore } from '../store/useToastStore'
import type { DeliveryType, NewOrderInput, Order, OrderItem, PaymentMethod, Product } from '../types'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <h2 className="mb-3 text-sm font-semibold text-cream">{title}</h2>
      {children}
    </div>
  )
}

const moneyText = (n?: number) => (n ? String(n).replace('.', ',') : '')

/** `/?editar=<id>` loads an existing order into the form; the key resets the form state when it changes. */
export function NewOrderPage() {
  const [params] = useSearchParams()
  const editId = params.get('editar')
  const editingOrder = useOrdersStore((s) => s.orders.find((o) => o.id === editId))
  return <NewOrderForm key={editingOrder?.id ?? 'new'} editingOrder={editingOrder} />
}

function NewOrderForm({ editingOrder }: { editingOrder?: Order }) {
  const navigate = useNavigate()
  const createOrder = useOrdersStore((s) => s.createOrder)
  const updateOrder = useOrdersStore((s) => s.updateOrder)
  const products = useProductsStore((s) => s.products)
  const pizzaPricing = useProductsStore((s) => s.pizzaPricing)
  const orders = useOrdersStore((s) => s.orders)
  const requestPrint = usePrintStore((s) => s.requestPrint)
  const pushToast = useToastStore((s) => s.push)

  const [items, setItems] = useState<OrderItem[]>(editingOrder?.items ?? [])
  const [pizzaModalProduct, setPizzaModalProduct] = useState<Product | null>(null)
  const [variantModalProduct, setVariantModalProduct] = useState<Product | null>(null)

  const [customerName, setCustomerName] = useState(editingOrder?.customerName ?? '')
  const [customerPhone, setCustomerPhone] = useState(editingOrder?.customerPhone ?? '')
  const [deliveryType, setDeliveryType] = useState<DeliveryType>(editingOrder?.deliveryType ?? 'entrega')
  const [address, setAddress] = useState(editingOrder?.address ?? '')
  const [addressReference, setAddressReference] = useState(editingOrder?.addressReference ?? '')
  const [deliveryFee, setDeliveryFee] = useState(moneyText(editingOrder?.deliveryFee))
  const [deliveryZoneId, setDeliveryZoneId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(editingOrder?.paymentMethod ?? 'dinheiro')
  const [changeFor, setChangeFor] = useState(moneyText(editingOrder?.changeFor))
  const [discount, setDiscount] = useState(moneyText(editingOrder?.discount))
  const [notes, setNotes] = useState(editingOrder?.notes ?? '')
  const [onCredit, setOnCredit] = useState(editingOrder?.onCredit ?? false)
  const [scheduledTime, setScheduledTime] = useState(editingOrder?.scheduledFor ? toTimeInput(editingOrder.scheduledFor) : '')

  const deliveryFeeValue = deliveryType === 'entrega' ? parseMoney(deliveryFee) : 0
  const discountValue = parseMoney(discount)
  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0)
  const total = Math.max(0, subtotal + deliveryFeeValue - discountValue)

  const scheduledFor = useMemo(
    () => resolveSchedule(scheduledTime, new Date(), editingOrder?.scheduledFor),
    [scheduledTime, editingOrder?.scheduledFor],
  )

  const canSubmit = useMemo(
    () => customerName.trim().length > 0 && items.length > 0 && (deliveryType === 'retirada' || address.trim().length > 0),
    [customerName, items.length, deliveryType, address],
  )

  const knownCustomer = useMemo(() => findCustomerByPhone(orders, customerPhone), [orders, customerPhone])

  // Typing a known phone fills in the fields that are still empty (never overwrites what was typed).
  const handlePhoneChange = (value: string) => {
    setCustomerPhone(value)
    const customer = findCustomerByPhone(orders, value)
    if (!customer) return
    if (!customerName.trim()) setCustomerName(customer.name)
    if (!address.trim() && customer.address) setAddress(customer.address)
    if (!addressReference.trim() && customer.addressReference) setAddressReference(customer.addressReference)
  }

  // Re-adds the customer's last order using today's prices; items no longer sold are skipped.
  const handleRepeatLast = () => {
    if (!knownCustomer) return
    const repriced = knownCustomer.lastItems.map((i) => repriceItem(i, products, pizzaPricing))
    const available = repriced.filter((i): i is OrderItem => i !== null)
    const skipped = repriced.length - available.length
    setItems(available)
    pushToast(
      skipped > 0
        ? {
            variant: 'info',
            message: 'Último pedido carregado',
            description: `${skipped} ${skipped === 1 ? 'item indisponível não foi adicionado' : 'itens indisponíveis não foram adicionados'}.`,
          }
        : { variant: 'success', message: 'Último pedido carregado' },
    )
  }

  const handleSelectProduct = (product: Product) => {
    if (product.pricingType === 'pizza') {
      setPizzaModalProduct(product)
    } else if (product.pricingType === 'variant') {
      setVariantModalProduct(product)
    } else {
      setItems((prev) => [...prev, buildFixedItem(product, 1)])
    }
  }

  const handleUpdateQuantity = (id: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.id !== id))
      return
    }
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, quantity, lineTotal: i.unitPrice * quantity } : i)),
    )
  }

  const resetForm = () => {
    setItems([])
    setCustomerName('')
    setCustomerPhone('')
    setDeliveryType('entrega')
    setAddress('')
    setAddressReference('')
    setDeliveryFee('')
    setDeliveryZoneId('')
    setPaymentMethod('dinheiro')
    setChangeFor('')
    setDiscount('')
    setNotes('')
    setScheduledTime('')
    setOnCredit(false)
  }

  const customerNotes = useCustomerNotesStore((s) => s.notes)

  const handleConfirm = () => {
    if (!canSubmit) {
      pushToast({
        variant: 'error',
        message: 'Complete os dados obrigatórios',
        description: 'Nome do cliente, endereço (se entrega) e ao menos 1 item.',
      })
      return
    }
    const input: NewOrderInput = {
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim() || undefined,
      deliveryType,
      address: deliveryType === 'entrega' ? address.trim() : undefined,
      addressReference: deliveryType === 'entrega' ? addressReference.trim() || undefined : undefined,
      items,
      paymentMethod,
      changeFor: paymentMethod === 'dinheiro' ? parseMoney(changeFor) || undefined : undefined,
      deliveryFee: deliveryFeeValue,
      discount: discountValue,
      notes: notes.trim() || undefined,
      scheduledFor,
      onCredit: onCredit || undefined,
      customerNote: customerNotes[phoneKey(customerPhone)]?.trim() || undefined,
    }
    if (editingOrder) {
      const updated = updateOrder(editingOrder.id, input)
      if (updated) requestPrint(updated)
      navigate('/pedidos')
      return
    }
    requestPrint(createOrder(input))
    resetForm()
  }

  // Ctrl+Enter confirms the order, unless a dialog (config modal, preview...) is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey)) return
      if (document.querySelector('[role="dialog"]')) return
      e.preventDefault()
      handleConfirm()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div>
      <PageHeader
        title={editingOrder ? `Editar pedido ${orderNumberLabel(editingOrder.number)}` : 'Novo Pedido'}
        subtitle={
          editingOrder ? 'As alterações geram um novo ticket marcado como ALTERADO' : 'Lançamento rápido para a cozinha'
        }
        actions={
          editingOrder && (
            <Button variant="ghost" icon={<X size={15} />} onClick={() => navigate('/pedidos')}>
              Cancelar edições
            </Button>
          )
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_400px]">
        <div className="rounded-xl border border-border bg-surface p-4 lg:h-[74vh]">
          <ProductPicker onSelect={handleSelectProduct} />
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-4 overflow-y-auto lg:h-[58vh] lg:pr-1">
            <Section title={`Comanda${items.length ? ` · ${items.length} ${items.length === 1 ? 'item' : 'itens'}` : ''}`}>
              <CartPanel items={items} onUpdateQuantity={handleUpdateQuantity} onRemove={(id) => handleUpdateQuantity(id, 0)} />
            </Section>

            <Section title="Cliente e entrega">
              <CustomerFields
                customerName={customerName}
                onCustomerNameChange={setCustomerName}
                customerPhone={customerPhone}
                onCustomerPhoneChange={handlePhoneChange}
                knownCustomer={knownCustomer}
                canRepeatLast={!editingOrder && items.length === 0}
                onRepeatLast={handleRepeatLast}
                scheduledTime={scheduledTime}
                onScheduledTimeChange={setScheduledTime}
                scheduleHint={scheduledFor ? formatSchedule(scheduledFor) : undefined}
                deliveryType={deliveryType}
                onDeliveryTypeChange={setDeliveryType}
                address={address}
                onAddressChange={setAddress}
                addressReference={addressReference}
                onAddressReferenceChange={setAddressReference}
                deliveryFee={deliveryFee}
                onDeliveryFeeChange={setDeliveryFee}
                deliveryZoneId={deliveryZoneId}
                onDeliveryZoneChange={setDeliveryZoneId}
              />
            </Section>

            <Section title="Pagamento">
              <PaymentFields
                paymentMethod={paymentMethod}
                onPaymentMethodChange={setPaymentMethod}
                changeFor={changeFor}
                onChangeForChange={setChangeFor}
                discount={discount}
                onDiscountChange={setDiscount}
                notes={notes}
                onNotesChange={setNotes}
                onCredit={onCredit}
                onOnCreditChange={setOnCredit}
              />
            </Section>
          </div>

          <div className="rounded-xl border border-gold-700/40 bg-surface-raised p-4">
            <div className="flex flex-col gap-1 text-sm text-muted">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              {deliveryFeeValue > 0 && (
                <div className="flex justify-between">
                  <span>Taxa de entrega</span>
                  <span>{formatCurrency(deliveryFeeValue)}</span>
                </div>
              )}
              {discountValue > 0 && (
                <div className="flex justify-between">
                  <span>Desconto</span>
                  <span>-{formatCurrency(discountValue)}</span>
                </div>
              )}
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
              <span className="font-display text-base font-semibold text-cream">Total</span>
              <AnimatePresence mode="wait">
                <motion.span
                  key={total}
                  initial={{ opacity: 0, y: -4, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.18 }}
                  className="font-display text-xl font-bold text-gold-400"
                >
                  {formatCurrency(total)}
                </motion.span>
              </AnimatePresence>
            </div>
            <Button
              size="lg"
              className="mt-3 w-full"
              icon={editingOrder ? <Pencil size={17} /> : <Printer size={17} />}
              disabled={!canSubmit}
              onClick={handleConfirm}
            >
              {editingOrder ? 'Salvar alterações e Ver Prévia' : 'Confirmar e Ver Prévia'}
              <kbd className="ml-1 hidden rounded border border-black/25 px-1.5 text-[10px] font-normal sm:inline">Ctrl+Enter</kbd>
            </Button>
          </div>
        </div>
      </div>

      <PizzaConfigModal
        product={pizzaModalProduct}
        onClose={() => setPizzaModalProduct(null)}
        onConfirm={(item) => {
          setItems((prev) => [...prev, item])
          setPizzaModalProduct(null)
        }}
      />
      <VariantConfigModal
        product={variantModalProduct}
        onClose={() => setVariantModalProduct(null)}
        onConfirm={(item) => {
          setItems((prev) => [...prev, item])
          setVariantModalProduct(null)
        }}
      />
    </div>
  )
}
