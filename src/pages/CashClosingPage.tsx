import { DollarSign, Printer, Receipt, XCircle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageHeader } from '../components/layout/PageHeader'
import { StatTile } from '../components/dashboard/StatTile'
import { Button } from '../components/ui/Button'
import { CashDrawerCard } from '../components/cash/CashDrawerCard'
import { ReceivablesCard } from '../components/cash/ReceivablesCard'
import { dayKey, isUnpaid, receivedAt } from '../lib/receivables'
import { EMPTY_CASH_DAY, useCashStore } from '../store/useCashStore'
import { computeCashDrawer } from '../lib/cashDrawer'
import { useOrdersStore } from '../store/useOrdersStore'
import { usePrintStore } from '../store/usePrintStore'
import { computeKpis, computePaymentBreakdown, type CashClosingData } from '../lib/dashboardStats'
import { formatCurrency } from '../lib/format'

const formatInt = (n: number) => String(Math.round(n))
import { useChartPalette } from '../lib/chartColors'

function todayInputValue() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function CashClosingPage() {
  const orders = useOrdersStore((s) => s.orders)
  const requestCashClosingPrint = usePrintStore((s) => s.requestCashClosingPrint)
  const palette = useChartPalette()
  const [dateValue, setDateValue] = useState(todayInputValue())
  const cashDay = useCashStore((s) => s.days[dateValue]) ?? EMPTY_CASH_DAY

  const dayOrders = useMemo(() => {
    return orders.filter((o) => {
      const d = new Date(o.createdAt)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      return key === dateValue
    })
  }, [orders, dateValue])

  const kpis = useMemo(() => computeKpis(dayOrders), [dayOrders])
  // Money is counted on the day it came in: a fiado paid today shows up today, not on the sale date.
  const receivedOrders = useMemo(
    () =>
      orders.filter((o) => {
        const at = receivedAt(o)
        return o.status !== 'cancelado' && !!at && dayKey(at) === dateValue
      }),
    [orders, dateValue],
  )
  const payments = useMemo(() => computePaymentBreakdown(receivedOrders), [receivedOrders])
  const receivable = useMemo(() => {
    const unpaid = orders.filter(isUnpaid)
    return { count: unpaid.length, total: unpaid.reduce((sum, o) => sum + o.total, 0) }
  }, [orders])

  const cashSales = payments.find((p) => p.method === 'dinheiro')?.total ?? 0
  const drawer = useMemo(() => computeCashDrawer(cashDay, cashSales), [cashDay, cashSales])

  const dateLabel = useMemo(
    () => new Date(`${dateValue}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }),
    [dateValue],
  )

  const handlePrint = () => {
    const data: CashClosingData = {
      dateLabel,
      totalOrders: kpis.totalOrders,
      cancelledOrders: kpis.cancelled,
      revenue: kpis.revenue,
      payments: payments.map((p) => ({ label: p.label, total: p.total, count: p.count })),
      receivable: receivable.count > 0 ? receivable : undefined,
      cash:
        cashDay.openingFloat > 0 || cashDay.withdrawals.length > 0 || cashDay.countedCash !== undefined
          ? {
              opening: drawer.opening,
              cashSales: drawer.cashSales,
              withdrawals: cashDay.withdrawals.map((w) => ({ description: w.description, amount: w.amount })),
              expected: drawer.expected,
              counted: drawer.counted,
              difference: drawer.difference,
            }
          : undefined,
    }
    requestCashClosingPrint(data)
  }

  return (
    <div>
      <PageHeader
        title="Fechamento de Caixa"
        subtitle="Resumo do dia para conferência"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={dateValue}
              onChange={(e) => setDateValue(e.target.value)}
              aria-label="Selecionar data"
              className="rounded-lg border border-border bg-bg-soft px-3 py-2 text-sm text-cream focus:border-gold-500/70 focus:outline-none"
            />
            <Button icon={<Printer size={16} />} onClick={handlePrint}>
              Imprimir fechamento do dia 
            </Button>
          </div>
        }
      />

      <p className="mb-4 text-sm capitalize text-muted">{dateLabel}</p>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Pedidos válidos" amount={kpis.totalOrders} format={formatInt} icon={Receipt} delay={0} />
        <StatTile label="Faturamento" amount={kpis.revenue} format={formatCurrency} icon={DollarSign} delay={0.05} />
        <StatTile label="Ticket médio" amount={kpis.averageTicket} format={formatCurrency} icon={Receipt} delay={0.1} />
        <StatTile label="Cancelados" amount={kpis.cancelled} format={formatInt} icon={XCircle} delay={0.15} />
      </div>

      <ReceivablesCard />

      <CashDrawerCard dateKey={dateValue} cashSales={cashSales} />

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[480px] text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-surface text-xs uppercase tracking-wide text-muted">
              <th className="px-4 py-3 font-medium">Forma de pagamento</th>
              <th className="px-4 py-3 font-medium">Pedidos</th>
              <th className="px-4 py-3 text-right font-medium">Total recebido</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.method} className="border-b border-border bg-surface last:border-0">
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-2 text-cream-dim">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: palette.paymentColors[p.method] }}
                      aria-hidden
                    />
                    {p.label}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted">{p.count}</td>
                <td className="px-4 py-3 text-right font-medium text-gold-400">{formatCurrency(p.total)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-surface-raised">
              <td className="px-4 py-3 font-semibold text-cream">Total</td>
              <td className="px-4 py-3 font-semibold text-cream">{payments.reduce((s, p) => s + p.count, 0)}</td>
              <td className="px-4 py-3 text-right font-semibold text-gold-400">
                {formatCurrency(payments.reduce((s, p) => s + p.total, 0))}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}
