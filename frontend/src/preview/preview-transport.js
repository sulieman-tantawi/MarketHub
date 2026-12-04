export const previewUsers = {
  customer: { id: '1', email: 'customer@preview.invalid', fullName: 'Rana Saleh', role: 'customer', isActive: true },
  merchant: { id: '2', email: 'merchant@preview.invalid', fullName: 'Omar Khalil', role: 'merchant', isActive: true },
  admin: { id: '3', email: 'admin@preview.invalid', fullName: 'Nour Ahmad', role: 'admin', isActive: true },
}

export const previewPassword = 'market-demo'
const currency = 'ILS'
const products = [
  { id: 101, title: 'Arch desk lamp', sku: 'MH-LAMP', category: 'Lighting', price: '79.00', stock_qty: 16, is_active: 1 },
  { id: 102, title: 'Linen notebook', sku: 'MH-NOTE', category: 'Stationery', price: '24.50', stock_qty: 8, is_active: 1 },
  { id: 103, title: 'Oak desk tray', sku: 'MH-TRAY', category: 'Office', price: '42.00', stock_qty: 0, is_active: 1 },
]
const productById = new Map(products.map((product) => [String(product.id), product]))
const cart = new Map([['101', 1], ['102', 2]])
const statusSequence = ['shipped', 'processing', 'confirmed', 'delivered', 'pending']
const stage = ['pending', 'confirmed', 'processing', 'shipped', 'delivered']
const date = '2026-12-04T09:30:00Z'
const receipts = new Map()

const cents = (price) => Math.round(Number(price) * 100)
const amount = (value) => (value / 100).toFixed(2)

function line(product, quantity) {
  const total = amount(cents(product.price) * quantity)
  return { productId: product.id, product_id: product.id, title: product.title, sku: product.sku,
    quantity, unitPrice: product.price, unit_price: product.price, lineTotal: total, line_total: total }
}

const orders = Array.from({ length: 23 }, (_, index) => {
  const product = products[index % products.length]
  const status = statusSequence[index % statusSequence.length]
  const id = 1207 - index
  const method = index % 2 === 0 ? 'cod' : 'mock_card'
  return {
    id, order_number: 'MH-' + id, status, currency, subtotal: product.price, total: product.price,
    shipping_fee: '0.00', discount: '0.00', item_count: 1, created_at: date, shipping_city: 'Nablus',
    shipping_country: 'PS', first_name: 'Rana', last_name: 'Saleh', items: [line(product, 1)],
    payment: { method, status: method === 'cod' && status !== 'delivered' ? 'unpaid' : 'paid',
      amount: product.price, currency, managedCheckout: true },
  }
})
let nextOrder = 1208

export function previewReceipt(order = orders.find((record) => record.id === 1207)) {
  return { orderId: order.id, orderNumber: order.order_number, status: order.status, currency: order.currency,
    subtotal: order.subtotal, total: order.total, items: order.items, payment: order.payment }
}

function cartData() {
  const items = [...cart].map(([productId, quantity]) => ({ productId, quantity }))
  return { storeId: '1', items, totalItems: items.reduce((sum, item) => sum + item.quantity, 0) }
}

function quote() {
  const items = [...cart].map(([id, quantity]) => line(productById.get(id), quantity))
  const total = amount(items.reduce((sum, item) => sum + cents(item.lineTotal), 0))
  return { currency, items, subtotal: total, total, cartFingerprint: JSON.stringify([...cart]) }
}

function response(body, status = 200) {
  return Response.json(body, { status })
}

function fail(message, status = 400) {
  return response({ success: false, message }, status)
}

function merchantDetail(order) {
  const nextStatus = stage[stage.indexOf(order.status) + 1] ?? null
  return { ...order, nextStatus, requiresCashConfirmation: nextStatus === 'delivered' && order.payment.method === 'cod' }
}

function handleOrders(path, query, method, body, headers) {
  const route = /^\/api\/stores\/1\/(checkout|customer-orders|merchant-orders)(?:\/(\d+|quote))?(\/status)?$/.exec(path)
  if (!route) return null
  const [, kind, selected, statusPath] = route
  const actor = headers.get('authorization')
  const required = kind === 'merchant-orders' ? 'merchant' : 'customer'
  if (actor !== 'Bearer preview-' + required) return fail('Choose the corresponding demo role.', 403)
  if (kind === 'checkout' && method === 'POST') {
    const key = headers.get('idempotency-key')
    if (!selected && key && receipts.has(key)) return response(receipts.get(key), 201)
    if (!cart.size) return fail('Your demo cart is empty.')
    const snapshot = quote()
    if (selected === 'quote') return response(snapshot)
    if (body.payment?.card?.number === '4000000000000002') return fail('Mock payment declined. Choose the approved demo card or Cash on Delivery.', 402)
    if (body.cartFingerprint !== snapshot.cartFingerprint) return fail('The demo cart changed. Reopen checkout.', 409)
    const id = nextOrder++
    const payment = { method: body.payment.method, status: body.payment.method === 'cod' ? 'unpaid' : 'paid', amount: snapshot.total,
      currency, managedCheckout: true }
    const order = { ...snapshot, id, order_number: 'MH-' + id, status: 'pending', shipping_fee: '0.00', discount: '0.00',
      item_count: snapshot.items.length, created_at: new Date().toISOString(), shipping_city: body.shippingCity,
      shipping_country: body.shippingCountry, first_name: 'Rana', last_name: 'Saleh', payment }
    orders.unshift(order)
    cart.clear()
    const receipt = previewReceipt(order)
    if (key) receipts.set(key, receipt)
    return response(receipt, 201)
  }

  if (!selected && method === 'GET') {
    const status = query.get('status')
    const filtered = status ? orders.filter((order) => order.status === status) : orders
    const limit = Number(query.get('limit')) || 10
    const offset = ((Number(query.get('page')) || 1) - 1) * limit
    return response({ orders: filtered.slice(offset, offset + limit), hasMore: filtered.length > offset + limit })
  }
  const order = orders.find((record) => String(record.id) === selected)
  if (!order) return fail('Demo order not found.', 404)
  if (method === 'PATCH' && statusPath && kind === 'merchant-orders') {
    const current = merchantDetail(order)
    if (body.expectedStatus !== order.status || body.status !== current.nextStatus ||
        (current.requiresCashConfirmation && body.cashCollected !== true)) return fail('Refresh the demo order and confirm the requested action.', 409)
    order.status = body.status
    if (current.requiresCashConfirmation) order.payment = { ...order.payment, status: 'paid' }
  }
  return response(kind === 'merchant-orders' ? merchantDetail(order) : order)
}

function handleCart(path, method, body) {
  const match = /^\/api\/cart\/1(?:\/items(?:\/(\d+))?)?$/.exec(path)
  if (!match) return null
  if (method === 'GET') return response(cartData())
  const product = String(match[1] ?? body.productId)
  if (method === 'DELETE') {
    if (match[1]) cart.delete(product)
    else cart.clear()
  } else {
    const quantity = Number(body.quantity) + (method === 'POST' ? (cart.get(product) ?? 0) : 0)
    if (!productById.has(product) || !Number.isSafeInteger(quantity) || quantity < 1 ||
        quantity > productById.get(product).stock_qty) return fail('Choose an available demo product and quantity.', 409)
    cart.set(product, quantity)
  }
  return response({ message: 'Demo cart updated.', cart: cartData() })
}

const analytics = {
  currency, period: { startDate: '2026-11-29', endDate: '2026-12-04' },
  overview: { totalRevenue: 1849, totalOrders: 23, revenueOrders: 18, averageOrderValue: 102.72 },
  trend: [245, 320, 315, 267, 390, 312].map((revenue, i) => ({
    date: new Date(Date.UTC(2026, 10, 29 + i)).toISOString().slice(0, 10), orders: i + 1, revenue,
  })),
  topProducts: products.map((product, index) => ({ ...product, unitsSold: 15 - index * 4, grossItemSales: 810 - index * 142 })),
  statuses: [{ status: 'delivered', total: 10 }, { status: 'processing', total: 7 }, { status: 'shipped', total: 6 }],
}
const monitoring = {
  database: { status: 'connected', responseTime: 9 },
  system: { status: 'operational', uptime: 16740, memoryUsageMB: 82, timestamp: date },
  metrics: { totalRequests: 340, averageResponseTime: 37, maxResponseTime: 120, errorRate: 0.6,
    successfulRequests: 324, redirects: 14, clientErrors: 2, serverErrors: 0,
    recentRequests: [{ method: 'GET', endpoint: '/api/inventory', status: 200, responseTime: 27, timestamp: date }] },
}

function teamData(path) {
  if (path === '/api/products') return products
  if (path === '/api/inventory') return { products, summary: { totalProducts: 3, totalUnits: 24, lowStock: 1, outOfStock: 1 } }
  if (path === '/api/inventory/movements') return [
    { id: 1, product_title: products[0].title, movement_type: 'OUT', quantity_change: -2,
      quantity_before: 18, quantity_after: 16, reason: 'Demo checkout', created_at: date },
  ]
  if (path === '/api/analytics/dashboard') return analytics
  if (path === '/api/monitoring/dashboard') return monitoring
  return null
}

export function installPreviewTransport() {
  if (!import.meta.env.DEV || !/^\/preview\/?$/.test(window.location.pathname)) return
  // Preview requests are handled here. No production or localhost API is forwarded.
  window.fetch = async (input, options = {}) => {
    if (options.signal?.aborted) throw new DOMException('Aborted', 'AbortError')
    const { pathname: path, searchParams } = new URL(input instanceof Request ? input.url : input, window.location.origin)
    const method = options.method || 'GET'
    const body = typeof options.body === 'string' ? JSON.parse(options.body) : {}
    const headers = new Headers(options.headers)
    const order = handleOrders(path, searchParams, method, body, headers)
    if (order) return order
    const demoCart = handleCart(path, method, body)
    if (demoCart) return demoCart

    if (path === '/api/auth/login') {
      const user = Object.values(previewUsers).find((record) => record.email === body.email)
      return user && body.password === previewPassword ? response({ user, token: 'preview-' + user.role, expiresIn: 3600 })
        : fail('Use a listed demo account and password.', 401)
    }
    if (path === '/api/auth/register') return response({ message: 'Demo registration completed.' }, 201)
    if (path === '/api/auth/logout') return response({ message: 'Demo session ended.' })
    if (path === '/api/profile/me') {
      if (method === 'PATCH') previewUsers.customer = { ...previewUsers.customer, fullName: body.fullName, phone: body.phone }
      return response({ user: previewUsers.customer })
    }
    if (/^\/api\/accounts(?:\/|$)/.test(path)) {
      const account = Object.values(previewUsers).find((user) => path.endsWith('/' + user.id)) || (path.endsWith('/me') ? previewUsers.admin : null)
      return method !== 'GET' ? fail('Account changes are disabled in the fixture preview.', 405)
        : account ? response({ account }) : fail('Use a demo account ID (1, 2, or 3).', 404)
    }
    const data = teamData(path)
    return method === 'GET' && data ? response({ success: true, data })
      : fail('This action needs the corresponding authenticated backend. Demo data is isolated.', 405)
  }
}
