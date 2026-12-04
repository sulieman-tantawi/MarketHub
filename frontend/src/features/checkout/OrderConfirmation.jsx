import { money } from './checkout-api.js'
import { OrderMessage, PageHeading, StatusBadge } from '../../components/orders/OrderUi.jsx'

import './checkout.css'

export default function OrderConfirmation({ order, onHistory, historyPath, onShop, shopPath, demo = false }) {
  return (
    <section className="mh-page mh-page--confirmation">
      <div className="mh-confirmation-heading">
        {order && <span className="mh-confirmation-icon" aria-hidden="true">✓</span>}
        <PageHeading title={order ? 'Order received' : 'Order confirmation'}
          description={order ? (demo ? 'This is a demo receipt from the local preview.' : 'Your order has been placed.') : 'Details appear here after a successful checkout.'} />
      </div>
      {order && (
        <div className="mh-checkout-grid">
          <section className="mh-card">
            <h2>Order details</h2>
            <dl className="mh-order-meta">
              <div><dt>Order number</dt><dd><strong>{order.orderNumber}</strong></dd></div>
              <div><dt>Order status</dt><dd><StatusBadge status={order.status} /></dd></div>
            </dl>

            {order.cartCleanup === 'pending' && <OrderMessage>The order is saved. Your cart has not been updated yet.</OrderMessage>}
          </section>
          <section className="mh-card">
            <h2>Purchased items</h2>
            <ul className="mh-lines">
              {order.items.map((item) => (
                <li key={item.productId}>
                  <div><strong>{item.title || 'Product ' + item.productId}</strong><small>{item.quantity} × {money(item.unitPrice, order.currency)}</small></div>
                  <span>{money(item.lineTotal, order.currency)}</span>
                </li>
              ))}
            </ul>
            <dl className="mh-totals"><div><dt>Total ({order.currency})</dt><dd>{money(order.total, order.currency)}</dd></div></dl>
          </section>
        </div>
      )}
      <div className="mh-feature-links">
        {onHistory && <button className="mh-button" type="button" onClick={onHistory}>View My Orders</button>}
        {!onHistory && historyPath && <a className="mh-button" href={historyPath}>View My Orders</a>}
        {onShop && <button className="mh-button mh-button--outline" type="button" onClick={onShop}>Back to cart</button>}
        {!onShop && shopPath && <a className="mh-button mh-button--outline" href={shopPath}>Back to checkout setup</a>}
      </div>
      {!onHistory && !historyPath && <p>Order history is available in the integrated customer application.</p>}
    </section>
  )
}
