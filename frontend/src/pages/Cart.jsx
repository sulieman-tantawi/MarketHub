import { useState, useEffect, useCallback, useRef } from 'react'

const API_BASE = (
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000'
).replace(/\/$/, '')

function CartContent({ storeId, token }) {
  const [cart, setCart] = useState({
    items: [],
    totalItems: 0
  })

  const [productId, setProductId] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const busy = useRef(false)

  const cartUrl =
    `${API_BASE}/api/cart/${encodeURIComponent(storeId)}`

  const request = useCallback(
    async (method, path = '', body, signal) => {
      const response = await fetch(cartUrl + path, {
        method,
        signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        ...(body !== undefined
          ? { body: JSON.stringify(body) }
          : {})
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || 'Cart operation failed.'
        )
      }

      return data
    },
    [cartUrl, token]
  )

  useEffect(() => {
    const controller = new AbortController()

    request('GET', '', undefined, controller.signal)
      .then(data => {
        if (!controller.signal.aborted) {
          setCart(data)
        }
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setError(err.message)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      })

    return () => controller.abort()
  }, [request])

  async function performAction(method, path, body) {
    if (loading || busy.current) return false

    busy.current = true

    setLoading(true)
    setError('')
    setMessage('')

    try {
      const data = await request(method, path, body)

      setCart(data.cart)
      setMessage(data.message)

      return true
    } catch (err) {
      setError(err.message)
      return false
    } finally {
      busy.current = false
      setLoading(false)
    }
  }

  async function addItem(event) {
    event.preventDefault()

    setError('')
    setMessage('')

    if (!/^[1-9]\d{0,19}$/.test(productId.trim())) {
      setError('Invalid product ID.')
      return
    }

    const amount = Number(quantity)

    if (
      !Number.isInteger(amount) ||
      amount < 1 ||
      amount > 99
    ) {
      setError('Quantity must be between 1 and 99.')
      return
    }

    const success = await performAction(
      'POST',
      '/items',
      {
        productId: productId.trim(),
        quantity: amount
      }
    )

    if (success) {
      setProductId('')
      setQuantity(1)
    }
  }

  async function updateQuantity(id, amount) {
    if (
      !Number.isInteger(amount) ||
      amount < 1 ||
      amount > 99
    ) return

    await performAction(
      'PATCH',
      `/items/${encodeURIComponent(id)}`,
      { quantity: amount }
    )
  }

  async function removeItem(id) {
    await performAction(
      'DELETE',
      `/items/${encodeURIComponent(id)}`
    )
  }

  async function clearCart() {
    if (!window.confirm('Clear your shopping cart?')) {
      return
    }

    await performAction('DELETE', '')
  }

  return (
    <section className="cart-page">
      <h2>Shopping Cart</h2>

      <p>Store: {storeId}</p>

      <form onSubmit={addItem}>
        <div>
          <label htmlFor="productId">
            Product ID
          </label>

          <input
            id="productId"
            type="text"
            value={productId}
            onChange={(event) =>
              setProductId(event.target.value)
            }
            required
            disabled={loading}
          />
        </div>

        <div>
          <label htmlFor="quantity">
            Quantity
          </label>

          <input
            id="quantity"
            type="number"
            min="1"
            max="99"
            value={quantity}
            onChange={(event) =>
              setQuantity(event.target.value)
            }
            required
            disabled={loading}
          />
        </div>

        <button type="submit" disabled={loading}>
          Add to Cart
        </button>
      </form>

      {loading && <p>Loading...</p>}

      {error && (
        <p role="alert" style={{ color: 'red' }}>
          {error}
        </p>
      )}

      {message && (
        <p role="status" style={{ color: 'green' }}>
          {message}
        </p>
      )}

      <h3>Cart Items</h3>

      {!loading && !error && cart.items.length === 0 && (
        <p>Your cart is empty.</p>
      )}

      {cart.items.map((item) => (
        <div
          key={item.productId}
          style={{
            border: '1px solid #888',
            padding: '12px',
            marginBottom: '10px'
          }}
        >
          <p>Product ID: {item.productId}</p>

          <button
            type="button"
            disabled={loading || item.quantity <= 1}
            onClick={() =>
              updateQuantity(
                item.productId,
                item.quantity - 1
              )
            }
          >
            -
          </button>

          <span style={{ margin: '0 12px' }}>
            {item.quantity}
          </span>

          <button
            type="button"
            disabled={loading || item.quantity >= 99}
            onClick={() =>
              updateQuantity(
                item.productId,
                item.quantity + 1
              )
            }
          >
            +
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => removeItem(item.productId)}
          >
            Remove
          </button>
        </div>
      ))}

      <h3>Total Items: {cart.totalItems}</h3>

      <button
        type="button"
        disabled={loading || cart.items.length === 0}
        onClick={clearCart}
      >
        Clear Cart
      </button>
    </section>
  )
}

function Cart({ storeId, token }) {
  if (!token) {
    return (
      <section>
        <h2>Shopping Cart</h2>
        <p>Please log in to access your cart.</p>
      </section>
    )
  }

  if (!storeId) {
    return (
      <section>
        <h2>Shopping Cart</h2>
        <p>Please select a store first.</p>
      </section>
    )
  }

  return (
    <CartContent
      key={JSON.stringify([storeId, token])}
      storeId={storeId}
      token={token}
    />
  )
}

export default Cart