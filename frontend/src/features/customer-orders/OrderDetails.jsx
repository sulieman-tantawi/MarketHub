import { useEffect, useState } from 'react'
import { OrderDialog, OrderMessage, StatusBadge } from '../../components/orders/OrderUi.jsx'
import { orderDate, orderMoney } from '../../components/orders/order-display.js'


export default function OrderDetails({ api, orderId, onClose }) {
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    api.details(orderId, controller.signal).then((result) => {
      if (!controller.signal.aborted) setOrder(result)
    }).catch((cause) => {
      if (!controller.signal.aborted) setError(cause.message)
    })
    return () => controller.abort()
  }, [api, orderId])

  return (
    <OrderDialog onClose={onClose} subtitle={order?.order_number}>
      {error ? <OrderMessage type="error">{error}</OrderMessage> : !order ? <OrderMessage type="loading">Loading order…</OrderMessage> : (
        <>
          <dl className="mh-order-meta">
            <div><dt>Order status</dt><dd><StatusBadge status={order.status} /></dd></div>
            <div><dt>Placed</dt><dd>{orderDate(order.created_at)}</dd></div>
            <div><dt>Shipping destination</dt><dd>{[order.shipping_city, order.shipping_country].filter(Boolean).join(', ') || 'Unavailable'}</dd></div>
          </dl>

          <h3>Purchased items</h3>
          {order.items.length ? (
            <ul className="mh-lines">
              {order.items.map((item, index) => (
                <li key={item.sku + ':' + index}>
                  <div><strong>{item.title}</strong><small>{item.quantity} × {orderMoney(item.unit_price, order.currency)}</small></div>
                  <span>{orderMoney(item.line_total, order.currency)}</span>
                </li>
              ))}
            </ul>
          ) : <OrderMessage>No item details are available for this order.</OrderMessage>}
          <dl className="mh-totals">
            <div><dt>Subtotal</dt><dd>{orderMoney(order.subtotal, order.currency)}</dd></div>
            <div><dt>Shipping</dt><dd>{orderMoney(order.shipping_fee, order.currency)}</dd></div>
            <div><dt>Discount</dt><dd>{orderMoney(order.discount, order.currency)}</dd></div>
            <div><dt>Total ({order.currency})</dt><dd>{orderMoney(order.total, order.currency)}</dd></div>
          </dl>
        </>
      )}
    </OrderDialog>
  )
}
