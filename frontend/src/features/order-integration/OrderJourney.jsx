import { useMemo, useState } from 'react'
import CheckoutPage from '../checkout/CheckoutPage.jsx'
import OrderConfirmation from '../checkout/OrderConfirmation.jsx'
import { checkoutApi } from '../checkout/checkout-api.js'
import CustomerOrdersPage from '../customer-orders/CustomerOrdersPage.jsx'
import { customerOrdersApi, historyOrderId } from '../customer-orders/orders.api.js'
import MerchantOrdersPage from '../merchant-orders/MerchantOrdersPage.jsx'
import { merchantOrdersApi } from '../merchant-orders/merchant-orders-api.js'

import { orderSearch, orderStore } from './order-navigation.js'

export default function OrderJourney({ page, token, user, order, onPlaced, navigate }) {
  const storeId = orderStore()
  const [storeInput, setStoreInput] = useState('')
  const base = '/api/stores/' + encodeURIComponent(storeId)
  const checkout = useMemo(() => checkoutApi({}, base + '/checkout', token), [base, token])
  const customer = useMemo(() => customerOrdersApi(undefined, base + '/customer-orders', token), [base, token])
  const merchant = useMemo(() => merchantOrdersApi(undefined, base + '/merchant-orders', token), [base, token])
  const role = page === 'merchant-orders' ? 'merchant' : 'customer'

  if (user.role !== role) return <p role="alert">This page is unavailable for your account.</p>
  if (!storeId) {
    return (
      <form className="mh-page" onSubmit={(event) => {
        event.preventDefault()
        const choice = orderStore('?storeId=' + encodeURIComponent(storeInput.trim()))
        if (choice) navigate(page, orderSearch(choice))
      }}>
        <label htmlFor="orders-store">Store ID</label>
        <input id="orders-store" value={storeInput} onChange={(event) => setStoreInput(event.target.value)} pattern="[1-9][0-9]{0,9}" required />
        <button type="submit" className="mh-button">View store</button>
      </form>
    )
  }

  if (page === 'merchant-orders') return <MerchantOrdersPage key={storeId} api={merchant} />
  if (page === 'customer-orders') {
    const selected = historyOrderId(window.location.search)
    return <CustomerOrdersPage key={[storeId, selected].join(':')} api={customer} initialOrderId={selected} />
  }
  if (page === 'order-confirmation') {
    const ownOrder = order?.userId === user.id && order.storeId === storeId ? order.result : null
    return <OrderConfirmation order={ownOrder} onShop={() => navigate('cart', orderSearch(storeId))} onHistory={() =>
      navigate('customer-orders', orderSearch(storeId, ownOrder?.orderId || historyOrderId(window.location.search)))} />
  }
  return <CheckoutPage key={storeId} api={checkout} contextKey={[user.id, storeId]}
    onBack={() => navigate('cart', orderSearch(storeId))}
    onPlaced={(result) => onPlaced({ userId: user.id, storeId, result })} />
}
