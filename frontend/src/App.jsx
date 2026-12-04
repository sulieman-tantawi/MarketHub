import FeatureShell from './components/orders/FeatureShell.jsx'
import { PageHeading } from './components/orders/OrderUi.jsx'
import DevelopmentCheckout from './features/checkout/DevelopmentCheckout.jsx'
import MerchantOrdersPage from './features/merchant-orders/MerchantOrdersPage.jsx'
import { merchantOrdersApi } from './features/merchant-orders/merchant-orders-api.js'

const page = window.location.pathname
const query = new URLSearchParams(window.location.search)
const scope = { tenantId: query.get('tenantId') || '', storeId: query.get('storeId') || '' }
const ready = Object.values(scope).every((id) => /^[1-9]\d*$/.test(id))
const api = merchantOrdersApi(scope)
const links = [{ href: '/merchant-orders', label: 'Merchant orders' }, { href: '/checkout', label: 'Checkout' }]

export default function App() {
  return (
    <FeatureShell links={import.meta.env.DEV ? links : []}>
      {import.meta.env.DEV && ['/checkout', '/order-confirmation'].includes(page) ? <DevelopmentCheckout />
        : import.meta.env.DEV && ready ? <MerchantOrdersPage api={api} /> : (
          <section className="mh-page mh-page--wide">
            <PageHeading title="Merchant orders" description={import.meta.env.DEV ? 'Choose the store for this local merchant development session.' : 'Merchant orders are available through the authenticated MarketHub application.'} />
            {import.meta.env.DEV && <form className="mh-card" action="/merchant-orders">
              <div className="mh-dev-fields">
                <div className="mh-field"><label htmlFor="merchant-tenant">Tenant ID</label><input id="merchant-tenant" name="tenantId" type="number" min="1" required /></div>
                <div className="mh-field"><label htmlFor="merchant-store">Store ID</label><input id="merchant-store" name="storeId" type="number" min="1" required /></div>
              </div>
              <button className="mh-button" type="submit">Open merchant orders</button>
            </form>}
          </section>
        )}
    </FeatureShell>
  )
}
