const pool = require('../../config/database');

async function getCustomerOrders(tenantId, storeId, customerId, page, limit, status) {
    let sql = 'SELECT id, order_number, status, total, currency, item_count, created_at'
        + ' FROM orders WHERE tenant_id = ? AND store_id = ? AND customer_id = ?';
    const params = [tenantId, storeId, customerId];
    if (status) {
        sql += ' AND status = ?';
        params.push(status);
    }
    sql += ' ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?';
    params.push(limit + 1, (page - 1) * limit);
    const [rows] = await pool.execute(sql, params);
    return { orders: rows.slice(0, limit), page, limit, hasMore: rows.length > limit };
}

async function getOrderDetails(tenantId, storeId, customerId, orderId) {
    const [rows] = await pool.execute(
        `SELECT o.id, o.order_number, o.status, o.currency, o.subtotal, o.shipping_fee,
                o.discount, o.total, o.item_count, o.shipping_city, o.shipping_country,
                o.created_at, o.updated_at, oi.id AS line_id, p.title, p.sku,
                oi.quantity, oi.unit_price, oi.line_total
         FROM orders o
         LEFT JOIN order_items oi ON oi.order_id = o.id AND oi.tenant_id = o.tenant_id
         LEFT JOIN products p ON p.id = oi.product_id AND p.tenant_id = o.tenant_id AND p.store_id = o.store_id
         WHERE o.tenant_id = ? AND o.store_id = ? AND o.customer_id = ? AND o.id = ?
         ORDER BY oi.id`,
        [tenantId, storeId, customerId, orderId]
    );
    if (rows.length === 0) return null;
    const items = [];
    let order;
    for (const { line_id, title, sku, quantity, unit_price, line_total, ...header } of rows) {
        order = header;
        if (line_id !== null && title !== null) items.push({ title, sku, quantity, unit_price, line_total });
    }
    return { ...order, items };
}

module.exports = { getCustomerOrders, getOrderDetails };
