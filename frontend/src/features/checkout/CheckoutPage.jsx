import { useEffect, useRef, useState } from 'react'
import { getCheckoutKey, money } from './checkout-api.js'
import { OrderMessage, PageHeading } from '../../components/orders/OrderUi.jsx'
import CountrySelect from '../../components/orders/CountrySelect.jsx'

import './checkout.css'

export default function CheckoutPage({ api, contextKey, onPlaced, onBack, quotePath }) {
  const [quote, setQuote] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [pending, setPending] = useState(false)

  const inFlight = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    api.quote(controller.signal).then((result) => {
      if (!controller.signal.aborted) setQuote(result)
    }).catch((cause) => {
      if (!controller.signal.aborted) setError(cause.message)
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [api])

  async function placeOrder(event) {
    event.preventDefault()
    if (inFlight.current) return
    inFlight.current = true
    setPending(true)
    setError('')
    const fields = new FormData(event.currentTarget)
    const shipping = {
      shippingCity: String(fields.get('city')).trim(),
      shippingCountry: String(fields.get('country')).trim().toUpperCase(),
    }
    try {

      const context = [contextKey, quote.cartFingerprint || quote.items.map(({ productId, quantity }) => [productId, quantity])]
      const request = await getCheckoutKey(context, shipping)
      const order = await api.place(shipping, request.key, quote)
      const titles = new Map(quote.items.map((item) => [item.productId, item.title]))
      onPlaced({ ...order, items: order.items.map((item) => ({ ...item, title: titles.get(item.productId) })) })
      request.clear()
    } catch (cause) {
      setError(cause.message)
    } finally {
      inFlight.current = false
      setPending(false)
    }
  }

  const back = onBack
    ? <button className="mh-button mh-button--outline" type="button" onClick={onBack}>Back to cart</button>
    : quotePath && <a className="mh-button mh-button--outline" href={quotePath}>Checkout setup</a>

  return (
    <section className="mh-page">
      <PageHeading title="Checkout" description="Review your items and enter your shipping information." action={back} />
      {loading && <OrderMessage type="loading">Checking items and prices…</OrderMessage>}
      {error && <OrderMessage type="error">{error}</OrderMessage>}
      {quote && (
        <div className="mh-checkout-grid">
          <form className="mh-card mh-checkout-form" onSubmit={placeOrder}>
            <h2>Shipping information</h2>
            <div className="mh-shipping-fields">
              <div className="mh-field">
                <label htmlFor="checkout-city">City</label>
                <input id="checkout-city" name="city" autoComplete="address-level2"
                  maxLength={80} required disabled={pending} />
              </div>
              <CountrySelect disabled={pending} />
            </div>

            <button className="mh-button" type="submit" disabled={pending}>{pending ? 'Placing order…' : 'Place order'}</button>
          </form>
          <section className="mh-card mh-checkout-summary" aria-labelledby="summary-heading">
            <h2 id="summary-heading">Order summary</h2>
            <ul className="mh-lines">
              {quote.items.map((item) => (
                <li key={item.productId}>
                  <div><strong>{item.title}</strong><small>{item.quantity} × {money(item.unitPrice, quote.currency)}</small></div>
                  <span>{money(item.lineTotal, quote.currency)}</span>
                </li>
              ))}
            </ul>
            <dl className="mh-totals">
              <div><dt>Subtotal</dt><dd>{money(quote.subtotal, quote.currency)}</dd></div>
              <div><dt>Total ({quote.currency})</dt><dd>{money(quote.total, quote.currency)}</dd></div>
            </dl>
          </section>
        </div>
      )}
    </section>
  )
}
