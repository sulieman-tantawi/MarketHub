import { useEffect, useRef, useState } from 'react'
import { OrderDialog, OrderFilter, OrderMessage, PageHeading, Pagination, StatusBadge } from '../../components/orders/OrderUi.jsx'
import { orderDate, orderMoney } from '../../components/orders/order-display.js'


const statuses = ['pending', 'paid', 'fulfilled', 'shipped', 'delivered', 'cancelled', 'refunded']

export default function MerchantOrdersPage({ api }) {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [data, setData] = useState(null)
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    api.list(page, status, controller.signal).then((result) => {
      if (!controller.signal.aborted) setData(result)
    }).catch((cause) => {
      if (!controller.signal.aborted) setError(cause.message)
    })
    return () => controller.abort()
  }, [api, page, status, refresh])

  function changePage(value) {
    setData(null)
    setError('')
    setPage(value)
  }

  return (
    <section className="mh-page mh-page--wide">
      <PageHeading title="Merchant orders" description="Review your store’s orders and manage fulfillment." />
      <section className="mh-card mh-table-card" aria-labelledby="store-orders-title">
        <div className="mh-table-controls">
          <h2 id="store-orders-title">Store orders</h2>
          <OrderFilter statuses={statuses} value={status} onChange={(value) => {
            if (value !== status) { changePage(1); setStatus(value) }
          }} />
        </div>
        {error ? <OrderMessage type="error">{error}</OrderMessage> : !data ? <OrderMessage type="loading">Loading orders…</OrderMessage>
          : !data.orders.length ? <OrderMessage>No orders match this filter.</OrderMessage> : (
          <div className="mh-table-scroll" role="region" aria-label="Merchant orders table" tabIndex={0}>
            <table className="mh-table">
              <thead><tr><th scope="col">Order</th><th scope="col">Order status</th>
                <th scope="col">Placed</th><th scope="col">Total</th><th scope="col">Details</th></tr></thead>
              <tbody>{data.orders.map((order) => (
                <tr key={order.id}>
                  <th scope="row" className="mh-order-number">{order.order_number}</th>
                  <td><StatusBadge status={order.status} /></td>

                  <td>{orderDate(order.created_at)}</td>
                  <td className="mh-money">{orderMoney(order.total, order.currency)}</td>
                  <td><button type="button" className="mh-button mh-button--outline mh-button--small"
                    aria-label={'View details for ' + order.order_number} onClick={() => setSelected(order.id)}>View details</button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
        <Pagination label="Merchant order pages" page={page} previous={page > 1 && Boolean(data)} next={Boolean(data?.hasMore)} onChange={changePage} />
      </section>
      {selected !== null && <MerchantOrderDetails key={selected} api={api} orderId={selected}
        onClose={() => setSelected(null)} onChanged={() => setRefresh((value) => value + 1)} />}
    </section>
  )
}

function MerchantOrderDetails({ api, orderId, onClose, onChanged }) {
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const pending = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    api.details(orderId, controller.signal).then((details) => {
      if (!controller.signal.aborted) setOrder(details)
    }).catch((cause) => {
      if (!controller.signal.aborted) setError(cause.message)
    })
    return () => controller.abort()
  }, [api, orderId])

  async function advance() {
    if (pending.current) return
    pending.current = true
    setSaving(true)
    setError('')
    try {
      setOrder(await api.transition(order.id, order.status, order.nextStatus))
      onChanged()
    } catch (cause) {
      setError(cause.message)
      if (cause.status === 409) {
        try { setOrder(await api.details(order.id)) } catch (refreshError) { setError(refreshError.message) }
        onChanged()
      }
    } finally {
      pending.current = false
      setSaving(false)

    }
  }

  return (
    <OrderDialog onClose={onClose} loading={saving} subtitle={order?.order_number}>
      {error && <OrderMessage type="error">{error}</OrderMessage>}
      {!order && !error && <OrderMessage type="loading">Loading order details…</OrderMessage>}
      {order && <>
        <dl className="mh-order-meta">
          <div><dt>Order status</dt><dd><StatusBadge status={order.status} /></dd></div>
          <div><dt>Customer</dt><dd>{[order.first_name, order.last_name].filter(Boolean).join(' ') || 'Unavailable'}</dd></div>
          <div><dt>Shipping destination</dt><dd>{[order.shipping_city, order.shipping_country].filter(Boolean).join(', ') || 'Unavailable'}</dd></div>
          <div><dt>Placed</dt><dd>{orderDate(order.created_at)}</dd></div>
        </dl>

        <h3>Order items</h3>
        {order.items.length ? (
          <ul className="mh-lines">
            {order.items.map((item) => (
              <li key={item.product_id}>
                <div><strong>{item.title}</strong><small>{item.quantity} × {orderMoney(item.unit_price, order.currency)}</small></div>
                <span>{orderMoney(item.line_total, order.currency)}</span>
              </li>
            ))}
          </ul>
        ) : <OrderMessage>No item details are available for this order.</OrderMessage>}
        <dl className="mh-totals"><div><dt>Total ({order.currency})</dt><dd>{orderMoney(order.total, order.currency)}</dd></div></dl>
        {order.nextStatus && (
          <div className="mh-dialog-actions">

            <button className="mh-button" type="button" disabled={saving} onClick={advance}>
              {saving ? 'Saving…' : 'Mark as ' + order.nextStatus}
            </button>
          </div>
        )}
      </>}
    </OrderDialog>
  )
}
