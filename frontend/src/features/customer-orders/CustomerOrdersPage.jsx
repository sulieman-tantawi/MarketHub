import { useEffect, useState } from 'react'
import OrderDetails from './OrderDetails.jsx'
import { OrderFilter, OrderMessage, PageHeading, Pagination, StatusBadge } from '../../components/orders/OrderUi.jsx'
import { orderDate, orderMoney } from '../../components/orders/order-display.js'

const statuses = ['pending', 'paid', 'fulfilled', 'shipped', 'delivered', 'cancelled', 'refunded']

export default function CustomerOrdersPage({ api, initialOrderId = null }) {
  const [data, setData] = useState(null)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [selected, setSelected] = useState(initialOrderId)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    api.list(page, 10, status, controller.signal).then((result) => {
      if (!controller.signal.aborted) setData(result)
    }).catch((cause) => {
      if (!controller.signal.aborted) setError(cause.message)
    })
    return () => controller.abort()
  }, [api, page, status])

  function changePage(value) {
    setData(null)
    setError('')
    setPage(value)
  }

  return (
    <section className="mh-page mh-page--wide">
      <PageHeading title="My Orders" description="Track your orders and open a receipt to see its details." />
      <section className="mh-card mh-table-card" aria-labelledby="history-title">
        <div className="mh-table-controls">
          <h2 id="history-title">Order history</h2>
          <OrderFilter statuses={statuses} value={status} onChange={(value) => {
            if (value !== status) { changePage(1); setStatus(value) }
          }} />
        </div>
        {error ? <OrderMessage type="error">{error}</OrderMessage> : !data ? <OrderMessage type="loading">Loading orders…</OrderMessage>
          : !data.orders.length ? <OrderMessage>No orders match this filter.</OrderMessage> : (
          <div className="mh-table-scroll" role="region" aria-label="Customer orders table" tabIndex={0}>
            <table className="mh-table">
              <thead><tr><th scope="col">Order</th><th scope="col">Placed</th><th scope="col">Order status</th>
                <th scope="col">Items</th><th scope="col">Total</th><th scope="col">Details</th></tr></thead>
              <tbody>{data.orders.map((order) => (
                <tr key={order.id}>
                  <th scope="row" className="mh-order-number">{order.order_number}</th>
                  <td>{orderDate(order.created_at)}</td>
                  <td><StatusBadge status={order.status} /></td>

                  <td>{order.item_count}</td>
                  <td className="mh-money">{orderMoney(order.total, order.currency)}</td>
                  <td><button type="button" className="mh-button mh-button--outline mh-button--small"
                    aria-label={'View details for ' + order.order_number} onClick={() => setSelected(order.id)}>View details</button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
        <Pagination label="Customer order pages" page={page} previous={page > 1 && Boolean(data)} next={Boolean(data?.hasMore)} onChange={changePage} />
      </section>
      {selected !== null && <OrderDetails key={selected} api={api} orderId={selected} onClose={() => setSelected(null)} />}
    </section>
  )
}
