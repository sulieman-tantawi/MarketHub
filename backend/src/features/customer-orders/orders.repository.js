const pool = require('../../config/database');

async function getCustomerOrders(
    tenantId, storeId, customerId, page, limit, status
) {
    let sql = `
        SELECT id, order_number, status, total,
               currency, item_count, created_at
        FROM orders
        WHERE tenant_id = ?
          AND store_id = ?
          AND customer_id = ?
    `;

    const params = [tenantId, storeId, customerId];

    if (status) {
        sql += ' AND status = ?';
        params.push(status);
    }

    sql += `
        ORDER BY created_at DESC, id DESC
        LIMIT ? OFFSET ?
    `;

    params.push(limit + 1, (page - 1) * limit);

    const [rows] = await pool.execute(sql, params);

    return {
        orders: rows.slice(0, limit),
        page,
        limit,
        hasMore: rows.length > limit
    };
}

async function getOrderDetails(
    tenantId, storeId, customerId, orderId
) {
    const [orders] = await pool.execute(
        `SELECT id, order_number, status, currency,
                subtotal, shipping_fee, discount,
                total, item_count, shipping_city,
                shipping_country, created_at, updated_at
         FROM orders
         WHERE tenant_id = ?
           AND store_id = ?
           AND customer_id = ?
           AND id = ?`,
        [tenantId, storeId, customerId, orderId]
    );

    if (orders.length === 0) {
        return null;
    }

    const [items] = await pool.execute(
        `SELECT p.title, p.sku,
                oi.quantity, oi.unit_price, oi.line_total
         FROM orders o
         JOIN order_items oi
             ON oi.order_id = o.id
             AND oi.tenant_id = o.tenant_id
         JOIN products p
             ON p.id = oi.product_id
             AND p.tenant_id = o.tenant_id
             AND p.store_id = o.store_id
         WHERE o.tenant_id = ?
           AND o.store_id = ?
           AND o.customer_id = ?
           AND o.id = ?`,
        [tenantId, storeId, customerId, orderId]
    );

    return {
        ...orders[0],
        items
    };
}

module.exports = {
    getCustomerOrders,
    getOrderDetails
};