import { formatCurrency, formatDateTime, orderNumberLabel } from '../../lib/format'
import { PAYMENT_LABELS, type Order } from '../../types'

/** Route sheet handed to the courier: one block per delivery, in the order they should be made. */
export function RouteSheet({ courierName, orders }: { courierName: string; orders: Order[] }) {
  const toCollect = orders.reduce((sum, o) => sum + o.total, 0)

  return (
    <div
      style={{
        width: '80mm',
        boxSizing: 'border-box',
        padding: '10px 8px',
        fontSize: 12,
        lineHeight: 1.45,
        fontFamily: '"Courier New", monospace',
        color: '#000',
        background: '#fff',
      }}
    >
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1 }}>FOLHA DE ROTA</div>
        <div style={{ fontSize: 18, fontWeight: 700 }}>{courierName}</div>
        <div>{formatDateTime(new Date().toISOString())}</div>
        <div style={{ fontWeight: 700 }}>
          {orders.length} {orders.length === 1 ? 'entrega' : 'entregas'}
        </div>
      </div>
      {orders.map((order, i) => (
        <div key={order.id} style={{ borderTop: '1px dashed #000', margin: '8px 0 0', paddingTop: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 14 }}>
            <span>
              {i + 1}. {orderNumberLabel(order.number)}
            </span>
            <span>{formatCurrency(order.total)}</span>
          </div>
          <div>{order.customerName}</div>
          {order.customerPhone && <div>Tel: {order.customerPhone}</div>}
          <div style={{ fontWeight: 700 }}>{order.address}</div>
          {order.addressReference && <div>Ref: {order.addressReference}</div>}
          {order.customerNote && <div>Cliente: {order.customerNote}</div>}
          <div>
            {order.onCredit && !order.paidAt ? 'FIADO - não cobrar' : PAYMENT_LABELS[order.paymentMethod]}
            {order.paymentMethod === 'dinheiro' && !order.onCredit && !!order.changeFor && order.changeFor > 0
              ? ` · troco p/ ${formatCurrency(order.changeFor)} (levar ${formatCurrency(Math.max(0, order.changeFor - order.total))})`
              : ''}
          </div>
          {order.notes && <div>Obs: {order.notes}</div>}
        </div>
      ))}
      <div
        style={{
          borderTop: '1px dashed #000',
          marginTop: 8,
          paddingTop: 6,
          display: 'flex',
          justifyContent: 'space-between',
          fontWeight: 700,
        }}
      >
        <span>Total das entregas</span>
        <span>{formatCurrency(toCollect)}</span>
      </div>
    </div>
  )
}
