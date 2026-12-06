import { Banknote, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../ui/Button'
import { TextField } from '../ui/FormControls'
import { EMPTY_CASH_DAY, useCashStore } from '../../store/useCashStore'
import { computeCashDrawer } from '../../lib/cashDrawer'
import { formatCurrency, formatTime } from '../../lib/format'
import { parseMoney } from '../../lib/parseMoney'
import { cn } from '../../lib/cn'

const moneyText = (n?: number) => (n ? String(n).replace('.', ',') : '')

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={cn('flex justify-between py-1 text-sm', strong ? 'font-semibold text-cream' : 'text-muted')}>
      <span>{label}</span>
      <span className={strong ? 'text-gold-400' : 'text-cream-dim'}>{value}</span>
    </div>
  )
}

/** Opening float, withdrawals (sangria / expenses) and the cash count for one day. */
export function CashDrawerCard({ dateKey, cashSales }: { dateKey: string; cashSales: number }) {
  const day = useCashStore((s) => s.days[dateKey]) ?? EMPTY_CASH_DAY
  const setOpeningFloat = useCashStore((s) => s.setOpeningFloat)
  const setCountedCash = useCashStore((s) => s.setCountedCash)
  const addWithdrawal = useCashStore((s) => s.addWithdrawal)
  const removeWithdrawal = useCashStore((s) => s.removeWithdrawal)

  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')

  const summary = computeCashDrawer(day, cashSales)
  const amountValue = parseMoney(amount)

  const handleAdd = () => {
    if (!description.trim() || amountValue <= 0) return
    addWithdrawal(dateKey, description.trim(), amountValue)
    setDescription('')
    setAmount('')
  }

  return (
    <section aria-label="Caixa em dinheiro" className="mb-6 rounded-xl border border-gold-700/40 bg-surface-raised p-4">
      <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold text-cream">
        <Banknote size={16} className="text-gold-400" />
        Dinheiro na gaveta
      </h2>
      <p className="mb-4 text-xs text-muted">Troco inicial, retiradas do dia e conferência do que foi contado.</p>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-3">
          {/* key = date, so the uncontrolled inputs reset when another day is picked */}
          <TextField
            key={`open-${dateKey}`}
            label="Troco inicial"
            inputMode="decimal"
            placeholder="0,00"
            defaultValue={moneyText(day.openingFloat)}
            onBlur={(e) => setOpeningFloat(dateKey, parseMoney(e.target.value))}
          />

          <div>
            <p className="mb-1.5 text-xs font-medium text-cream-dim">Saídas do caixa (sangria, gelo, gás…)</p>
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                handleAdd()
              }}
            >
              <div className="min-w-0 flex-1">
                <TextField
                  aria-label="Descrição da saída"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Descrição"
                />
              </div>
              <div className="w-24">
                <TextField
                  aria-label="Valor da saída"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0,00"
                />
              </div>
              <Button
                type="submit"
                aria-label="Adicionar saída"
                icon={<Plus size={15} />}
                disabled={!description.trim() || amountValue <= 0}
              />
            </form>
            {day.withdrawals.length > 0 && (
              <ul className="mt-2 divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
                {day.withdrawals.map((w) => (
                  <li key={w.id} className="flex items-center gap-2 px-3 py-2 text-sm">
                    <span className="text-xs text-muted-dim">{formatTime(w.at)}</span>
                    <span className="min-w-0 flex-1 truncate text-cream-dim">{w.description}</span>
                    <span className="font-medium text-status-error">-{formatCurrency(w.amount)}</span>
                    <button
                      onClick={() => removeWithdrawal(dateKey, w.id)}
                      aria-label={`Remover saída ${w.description}`}
                      className="rounded-md p-1 text-muted hover:bg-status-error-bg hover:text-status-error"
                    >
                      <Trash2 size={13} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div className="rounded-lg border border-border bg-surface p-3">
            <Row label="Troco inicial" value={formatCurrency(summary.opening)} />
            <Row label="Vendas em dinheiro" value={`+ ${formatCurrency(summary.cashSales)}`} />
            <Row label="Saídas" value={`- ${formatCurrency(summary.withdrawalsTotal)}`} />
            <div className="mt-1 border-t border-border pt-1">
              <Row label="Esperado na gaveta" value={formatCurrency(summary.expected)} strong />
            </div>
          </div>

          <TextField
            key={`count-${dateKey}`}
            label="Dinheiro contado"
            inputMode="decimal"
            placeholder="Conte a gaveta e informe aqui"
            defaultValue={moneyText(day.countedCash)}
            onBlur={(e) => setCountedCash(dateKey, e.target.value.trim() ? parseMoney(e.target.value) : undefined)}
          />

          {summary.difference !== undefined && (
            <p
              role="status"
              className={cn(
                'rounded-lg px-3 py-2 text-sm font-medium',
                summary.difference === 0
                  ? 'bg-status-printed-bg text-status-printed'
                  : 'bg-status-error-bg text-status-error',
              )}
            >
              {summary.difference === 0
                ? 'Caixa conferido: sem diferença.'
                : summary.difference > 0
                  ? `Sobra de ${formatCurrency(summary.difference)}`
                  : `Falta de ${formatCurrency(Math.abs(summary.difference))}`}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
