import { useState, useSyncExternalStore } from 'react'
import CheckoutPage from '../features/checkout/CheckoutPage.jsx'
import OrderConfirmation from '../features/checkout/OrderConfirmation.jsx'
import { checkoutApi } from '../features/checkout/checkout-api.js'
import CustomerOrdersPage from '../features/customer-orders/CustomerOrdersPage.jsx'
import { customerOrdersApi } from '../features/customer-orders/orders.api.js'
import MerchantOrdersPage from '../features/merchant-orders/MerchantOrdersPage.jsx'
import { merchantOrdersApi } from '../features/merchant-orders/merchant-orders-api.js'
import ProductsPage from '../features/product-management/ProductsPage.jsx'
import InventoryPage from '../features/inventory/InventoryPage.jsx'
import AnalyticsPage from '../features/analytics/AnalyticsPage.jsx'
import MonitoringPage from '../features/monitoring/MonitoringPage.jsx'
import { PageHeading } from '../components/orders/OrderUi.jsx'
import { AuthContext } from '../context/auth-context.js'
import { AuthProvider } from '../context/AuthContext.jsx'
import Login from '../pages/Login.jsx'
import Register from '../pages/Register.jsx'
import Profile from '../pages/Profile.jsx'
import Cart from '../pages/Cart.jsx'
import AccountManagement from '../pages/AccountManagement.jsx'
import { profileApi } from '../services/api.js'
import { previewPassword, previewReceipt, previewUsers } from './preview-transport.js'
import './preview.css'

const sections = [
  { label: 'Customer', links: [
    ['customer/profile', 'Profile'], ['customer/cart', 'Shopping cart'], ['customer/checkout', 'Checkout & payment'],
    ['customer/confirmation', 'Order confirmation'], ['customer/orders', 'My Orders'],
    ['customer/login', 'Login'], ['customer/register', 'Registration'],
  ] },
  { label: 'Merchant', links: [
    ['merchant', 'Merchant dashboard'], ['merchant/products', 'Product management'], ['merchant/inventory', 'Inventory'],
    ['merchant/orders', 'Merchant orders'], ['merchant/analytics', 'Sales analytics'],
  ] },
  { label: 'Admin', links: [['admin/accounts', 'Account management'], ['admin/monitoring', 'Monitoring']] },
]
const checkout = checkoutApi({}, '/api/stores/1/checkout', 'preview-customer')
const customerOrders = customerOrdersApi(undefined, '/api/stores/1/customer-orders', 'preview-customer')
const merchantOrders = merchantOrdersApi(undefined, '/api/stores/1/merchant-orders', 'preview-merchant')
const href = (key) => '#/' + key
const go = (key) => { window.location.hash = href(key) }
const path = () => window.location.hash.replace(/^#\/?/, '')
function subscribe(callback) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

function FixtureIdentity({ role, children }) {
  const token = 'preview-' + role
  const value = {
    user: previewUsers[role], token, isAuthenticated: true,
    updateProfile: async (details) => (await profileApi.update(token, details)).user,
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

function PreviewLanding({ merchantOnly = false }) {
  const groups = merchantOnly ? sections.filter((section) => section.label === 'Merchant') : sections
  return (
    <section className="mh-page mh-page--wide">
      <PageHeading title={merchantOnly ? 'Merchant dashboard' : 'Full Project Preview'}
        description={merchantOnly ? 'Open the available management, inventory, fulfillment and reporting screens.'
          : 'Explore the available MarketHub screens using local sample data.'} />
      <div className="mh-preview-overview">
        {groups.map(({ label, links }) => (
          <section key={label} className="mh-card">
            <h2>{label}</h2>
            <ul>{links.filter(([id]) => id !== 'merchant').map(([id, title]) => <li key={id}><a href={href(id)}>{title}</a></li>)}</ul>
          </section>
        ))}
      </div>
      {!merchantOnly && (
        <section className="mh-card mh-preview-unavailable">
          <h2>Not available in the current branches</h2>
          <p>Storefront, product details, storefront search and filters, and store access management.</p>
        </section>
      )}
    </section>
  )
}

function AuthPreview({ registration = false }) {
  return (
    <div className="app-content mh-preview-form">
      <AuthProvider key={registration ? 'register' : 'login'}>
        {registration ? <Register onSuccess={() => go('customer/login')} />
          : <>
            <Login onSuccess={(user) => go(user.role === 'merchant' ? 'merchant' : user.role === 'admin' ? 'admin/accounts' : 'customer/profile')} />
            <details className="mh-demo-accounts">
              <summary>Demo sign-in credentials</summary>
              <ul>{Object.values(previewUsers).map(({ email }) => <li key={email}>{email}</li>)}</ul>
              <p>Demo password for all three accounts <code>{previewPassword}</code></p>
            </details>
          </>}
      </AuthProvider>
    </div>
  )
}

export default function PreviewApp() {
  const selected = useSyncExternalStore(subscribe, path)
  const [receipt, setReceipt] = useState(null)
  const [historyOrder, setHistoryOrder] = useState(null)

  function history(orderId) {
    setHistoryOrder(orderId ?? null)
    go('customer/orders')
  }

  function content() {
    switch (selected) {
      case 'customer/login': return <AuthPreview />
      case 'customer/register': return <AuthPreview registration />
      case 'customer/profile': return <div className="app-content mh-preview-form"><FixtureIdentity role="customer"><Profile /></FixtureIdentity></div>
      case 'customer/cart': return (
        <div className="app-content mh-preview-form">
          <p>Demo store 1 · Product IDs 101 and 102 are available.</p>
          <Cart storeId="1" token="preview-customer" />
          <div className="mh-feature-links"><button type="button" onClick={() => go('customer/checkout')}>Go to checkout</button></div>
        </div>
      )
      case 'customer/checkout': return <CheckoutPage api={checkout} contextKey="preview-store-1"
        onPlaced={(order) => { setReceipt(order); go('customer/confirmation') }} onBack={() => go('customer/cart')} />
      case 'customer/confirmation': return (
        <>
          {!receipt && <div className="mh-page mh-preview-example">
            <button type="button" className="mh-button mh-button--outline" onClick={() => setReceipt(previewReceipt())}>Show demo receipt</button>
          </div>}
          <OrderConfirmation demo order={receipt} onHistory={() => history(receipt?.orderId)} onShop={() => go('customer/cart')} />
        </>
      )
      case 'customer/orders': return <CustomerOrdersPage api={customerOrders} initialOrderId={historyOrder} />
      case 'merchant': return <PreviewLanding merchantOnly />
      case 'merchant/products': return <ProductsPage />
      case 'merchant/inventory': return <InventoryPage />
      case 'merchant/orders': return <MerchantOrdersPage api={merchantOrders} />
      case 'merchant/analytics': return <AnalyticsPage />
      case 'admin/accounts': return <div className="app-content mh-preview-form">
        <FixtureIdentity role="admin"><AccountManagement preview /></FixtureIdentity>
      </div>
      case 'admin/monitoring': return <MonitoringPage />
      default: return <PreviewLanding />
    }
  }

  return (
    <div className="mh-preview">
      <a className="mh-preview-skip" href="#preview-content" onClick={(event) => {
        event.preventDefault()
        document.getElementById('preview-content').focus()
      }}>Skip to content</a>
      <header className="mh-preview-topbar">
        <a href="#/"><strong>MarketHub</strong><span>Full Project Preview</span></a>
        <span className="mh-preview-chip">Development only</span>
      </header>
      <div className="mh-preview-layout">
        <aside className="mh-preview-sidebar">
          <nav aria-label="Preview features">
            <a href="#/" className="mh-preview-link" aria-current={selected === '' ? 'page' : undefined}>Overview</a>
            {sections.map(({ label, links }) => (
              <section key={label} aria-label={label}>
                <h2>{label}</h2>
                {links.map(([id, title]) => <a key={id} href={href(id)} className="mh-preview-link"
                  aria-current={id === selected ? 'page' : undefined}
                  onClick={() => { if (id === 'customer/orders' && selected !== id) setHistoryOrder(null) }}>{title}</a>)}
              </section>
            ))}
          </nav>
        </aside>
        <div id="preview-content" tabIndex={-1} className="mh-preview-content">
          <p className="mh-preview-notice">Demo data only. Changes stay in this browser session. Team management screens use read-only fixtures.</p>
          {content()}
        </div>
      </div>
    </div>
  )
}
