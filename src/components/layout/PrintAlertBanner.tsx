import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, Printer } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../ui/Button'
import { useOrdersStore } from '../../store/useOrdersStore'
import { usePrintStore } from '../../store/usePrintStore'
import { orderNumberLabel } from '../../lib/format'

/** A "novo" order that was never sent to the printer is flagged after this long. */
const UNPRINTED_AFTER_MS = 3 * 60_000
/** Older orders are history, not something the kitchen is still waiting for. */
const MAX_AGE_MS = 12 * 60 * 60_000

function minutesSince(iso: string, now: number): number {
  return Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000))
}

export function PrintAlertBanner() {
  const orders = useOrdersStore((s) => s.orders)
  const requestPrint = usePrintStore((s) => s.requestPrint)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])

  // Oldest first, so the order that has been waiting the longest is the one shown.
  const pending = useMemo(
    () =>
      orders
        .filter((o) => {
          const age = now - new Date(o.createdAt).getTime()
          if (age > MAX_AGE_MS) return false
          return o.status === 'erro_impressao' || (o.status === 'novo' && age >= UNPRINTED_AFTER_MS)
        })
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [orders, now],
  )

  const first = pending[0]

  return (
    <AnimatePresence initial={false}>
      {first && (
        <motion.div
          role="alert"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="overflow-hidden border-b border-status-error/40 bg-status-error-bg"
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 sm:px-6">
            <motion.span
              aria-hidden
              className="flex shrink-0"
              animate={{ rotate: [0, -14, 14, -9, 9, 0] }}
              transition={{ duration: 0.7, repeat: Infinity, repeatDelay: 3 }}
            >
              <AlertTriangle size={16} className="text-status-error" />
            </motion.span>
            <p className="min-w-0 flex-1 text-sm text-status-error">
              <strong>
                {first.status === 'erro_impressao'
                  ? `Pedido ${orderNumberLabel(first.number)} com erro de impressão`
                  : `Pedido ${orderNumberLabel(first.number)} sem impressão há ${minutesSince(first.createdAt, now)} min`}
              </strong>
              {pending.length > 1 && (
                <>
                  {' '}
                  · +{pending.length - 1} {pending.length === 2 ? 'outro' : 'outros'} aguardando
                </>
              )}
            </p>
            <div className="flex items-center gap-2">
              <Link
                to="/pedidos"
                className="text-xs font-medium text-status-error underline-offset-2 hover:underline"
              >
                Ver pedidos
              </Link>
              <Button size="sm" variant="danger" icon={<Printer size={14} />} onClick={() => requestPrint(first)}>
                Reimprimir
              </Button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
