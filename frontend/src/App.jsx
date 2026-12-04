import FeatureShell from './components/orders/FeatureShell.jsx'
import { PageHeading } from './components/orders/OrderUi.jsx'
import CustomerOrdersPage from './features/customer-orders/CustomerOrdersPage.jsx'
import { customerOrdersApi, historyOrderId } from './features/customer-orders/orders.api.js'

const params = new URLSearchParams(window.location.search)
const fields = [['tenantId', 'Tenant ID'], ['storeId', 'Store ID'], ['customerId', 'Customer ID']]
const scope = Object.fromEntries(fields.map(([key]) => [key, Number(params.get(key))]))
const ready = Object.values(scope).every((value) => Number.isSafeInteger(value) && value > 0)
const api = customerOrdersApi(scope)

export default function App() {
  return (
    <FeatureShell links={import.meta.env.DEV ? [{ href: '/customer-orders', label: 'My Orders' }] : []}>
      {import.meta.env.DEV && ready ? (
        <CustomerOrdersPage api={api} initialOrderId={historyOrderId(window.location.search)} />
      ) : (
        <section className="mh-page">
          <PageHeading title="My Orders" description={import.meta.env.DEV ? 'Select a local customer to inspect order history.' : 'Order history is available through the authenticated MarketHub application.'} />
          {import.meta.env.DEV && <form className="mh-card" action="/customer-orders">
            <div className="mh-dev-fields">{fields.map(([key, label]) => <div className="mh-field" key={key}>
              <label htmlFor={key}>{label}</label><input id={key} name={key} type="number" min="1" required />
            </div>)}</div>
            <button className="mh-button" type="submit">Open order history</button>
          </form>}
        </section>
      )}
    </FeatureShell>
  )
}
