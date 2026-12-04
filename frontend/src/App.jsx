import FeatureShell from './components/orders/FeatureShell.jsx'
import DevelopmentCheckout from './features/checkout/DevelopmentCheckout.jsx'
import { PageHeading } from './components/orders/OrderUi.jsx'

const links = [{ href: '/checkout', label: 'Checkout' }, { href: '/order-confirmation', label: 'Order confirmation' }]

export default function App() {
  return (
    <FeatureShell links={import.meta.env.DEV ? links : []}>
      {import.meta.env.DEV
        ? <DevelopmentCheckout />
        : <section className="mh-page"><PageHeading title="Checkout" description="Checkout is available through the authenticated MarketHub application." /></section>}
    </FeatureShell>
  )
}
