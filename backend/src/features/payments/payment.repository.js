const PAYMENT_COLUMNS = 'p.provider AS payment_provider, p.status AS payment_status, p.amount AS payment_amount,'
    + ' p.currency AS payment_currency, (p.checkout_order_id IS NOT NULL) AS managed_checkout';

const PAYMENT_JOIN = `LEFT JOIN payments p ON p.id = COALESCE(
        (SELECT id FROM payments WHERE checkout_order_id = o.id AND tenant_id = o.tenant_id),
        (SELECT MAX(id) FROM payments WHERE order_id = o.id AND tenant_id = o.tenant_id)
    ) AND p.tenant_id = o.tenant_id AND p.order_id = o.id`;

async function createCheckoutPayment(connection, { orderId, tenantId, currency, total }, payment) {
    await connection.execute(
        `INSERT INTO payments (
            tenant_id, order_id, provider, status, amount, currency, created_at, checkout_order_id
         ) VALUES (?, ?, ?, ?, ?, ?, NOW(), ?)`,
        [tenantId, orderId, payment.provider, payment.status, total, currency, orderId]
    );
}

async function lockCheckoutPayment(connection, tenantId, orderId) {
    const [rows] = await connection.execute(
        `SELECT id, provider, status, amount, currency FROM payments
         WHERE checkout_order_id = ? AND order_id = ? AND tenant_id = ? FOR UPDATE`,
        [orderId, orderId, tenantId]
    );
    return rows[0] || null;
}

async function captureCash(connection, tenantId, orderId, paymentId) {
    const [result] = await connection.execute(
        `UPDATE payments SET status = 'captured'
         WHERE id = ? AND checkout_order_id = ? AND order_id = ? AND tenant_id = ?
           AND provider = 'cod' AND status = 'unpaid'`,
        [paymentId, orderId, orderId, tenantId]
    );
    return result.affectedRows === 1;
}

function withPayment({ payment_provider, payment_status, payment_amount, payment_currency, managed_checkout, ...order }) {
    if (!payment_provider) return { ...order, payment: null };
    return {
        ...order,
        payment: {
            method: payment_provider === 'card' && managed_checkout ? 'mock_card' : payment_provider,
            status: payment_status === 'captured' ? 'paid' : payment_status,
            amount: payment_amount,
            currency: payment_currency,
            managedCheckout: Boolean(managed_checkout)
        }
    };
}

module.exports = { PAYMENT_COLUMNS, PAYMENT_JOIN, withPayment, createCheckoutPayment, lockCheckoutPayment, captureCash };
