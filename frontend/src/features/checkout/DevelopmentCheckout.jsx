import CheckoutPage from './CheckoutPage.jsx'
import OrderConfirmation from './OrderConfirmation.jsx'
import { checkoutApi, developmentCheckout } from './checkout-api.js'
import { PageHeading } from '../../components/orders/OrderUi.jsx'

const confirmationSlot = 'markethub.checkout.confirmation'
const checkoutContext = developmentCheckout(window.location.search)
const api = checkoutContext ? checkoutApi(checkoutContext) : null

function orderPlaced(order) {
  sessionStorage.setItem(confirmationSlot, JSON.stringify(order))
  window.location.assign('/order-confirmation')
}

export default function DevelopmentCheckout() {
  if (window.location.pathname === '/order-confirmation') {
    let order = null
    try { order = JSON.parse(sessionStorage.getItem(confirmationSlot)) } catch { /* Invalid local receipt. */ }
    return <OrderConfirmation order={order} shopPath="/" />
  }
  if (api) return <CheckoutPage api={api} contextKey={checkoutContext} onPlaced={orderPlaced} quotePath="/" />

  return (
    <section className="mh-page">
      <PageHeading title="Checkout setup" description="Open checkout for a local test customer and cart." />
      <form className="mh-card" action="/checkout">
        <div className="mh-dev-fields">
          <div className="mh-field"><label htmlFor="checkout-tenant">Tenant ID</label><input id="checkout-tenant" name="tenantId" type="number" min="1" required /></div>
          <div className="mh-field"><label htmlFor="checkout-store">Store ID</label><input id="checkout-store" name="storeId" type="number" min="1" required /></div>
          <div className="mh-field"><label htmlFor="checkout-customer">Customer ID</label><input id="checkout-customer" name="customerId" type="number" min="1" required /></div>
          <div className="mh-field"><label htmlFor="checkout-items">Cart items <span>(product:quantity)</span></label><input id="checkout-items" name="items" placeholder="101:2,102:1" required /></div>
        </div>
        <button type="submit" className="mh-button">Open checkout</button>
      </form>
    </section>
  )
}
