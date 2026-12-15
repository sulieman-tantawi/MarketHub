const pool = require('../../config/database');
const { PAYMENT_JOIN } = require('../payments/payment.repository');

const REVENUE_CONDITION = `
  p.status = 'captured'
  AND p.currency = o.currency
  AND o.currency = ?
  AND o.status NOT IN ('cancelled', 'refunded')
`;

async function getOverview(tenantId, storeId, startDate, endDate, currency) {
  const [rows] = await pool.query(
    `SELECT
       COUNT(*) AS totalOrders,
       COALESCE(SUM(CASE WHEN ${REVENUE_CONDITION}
         THEN p.amount ELSE 0 END), 0) AS totalRevenue,
       COUNT(CASE WHEN ${REVENUE_CONDITION}
         THEN 1 END) AS revenueOrders,
       COALESCE(AVG(CASE WHEN ${REVENUE_CONDITION}
         THEN p.amount END), 0) AS averageOrderValue
     FROM orders o
     ${PAYMENT_JOIN}
     WHERE o.tenant_id = ? AND o.store_id = ?
       AND o.created_at >= ? AND o.created_at < ?`,
    [currency, currency, currency, tenantId, storeId, startDate, endDate]
  );

  return rows[0];
}

async function getSalesTrend(tenantId, storeId, startDate, endDate, currency) {
  const [rows] = await pool.query(
    `SELECT DATE_FORMAT(o.created_at, '%Y-%m-%d') AS date,
            COUNT(*) AS orders,
            COALESCE(SUM(p.amount), 0) AS revenue
     FROM orders o
     ${PAYMENT_JOIN}
     WHERE o.tenant_id = ? AND o.store_id = ?
       AND o.created_at >= ? AND o.created_at < ?
       AND (${REVENUE_CONDITION})
     GROUP BY DATE_FORMAT(o.created_at, '%Y-%m-%d')
     ORDER BY date ASC`,
    [tenantId, storeId, startDate, endDate, currency]
  );

  return rows;
}

async function getTopProducts(tenantId, storeId, startDate, endDate, currency) {
  const [rows] = await pool.query(
    `SELECT STRAIGHT_JOIN product.id, product.title, product.sku,
            SUM(oi.quantity) AS unitsSold,
            SUM(oi.line_total) AS grossItemSales
     FROM orders o
     ${PAYMENT_JOIN}
     JOIN order_items oi ON oi.order_id = o.id
     JOIN products product ON product.id = oi.product_id
     WHERE o.tenant_id = ? AND o.store_id = ?
       AND oi.tenant_id = o.tenant_id
       AND product.tenant_id = o.tenant_id
       AND product.store_id = o.store_id
       AND o.created_at >= ? AND o.created_at < ?
       AND (${REVENUE_CONDITION})
     GROUP BY product.id, product.title, product.sku
     ORDER BY unitsSold DESC, grossItemSales DESC
     LIMIT 10`,
    [tenantId, storeId, startDate, endDate, currency]
  );

  return rows;
}

async function getOrderStatuses(tenantId, storeId, startDate, endDate) {
  const [rows] = await pool.query(
    `SELECT status, COUNT(*) AS total
     FROM orders
     WHERE tenant_id = ? AND store_id = ?
       AND created_at >= ? AND created_at < ?
     GROUP BY status
     ORDER BY total DESC`,
    [tenantId, storeId, startDate, endDate]
  );

  return rows;
}


async function getEventStats(tenantId, storeId, startDate, endDate) {
  const table = process.env.PARTITIONED_EVENTS_ENABLED === 'true'
    ? 'events_partitioned'
    : 'events';

  const [rows] = await pool.query(
    `SELECT event_type AS eventType, COUNT(*) AS total
     FROM ${table}
     WHERE tenant_id = ? AND store_id = ?
       AND occurred_at >= ? AND occurred_at < ?
     GROUP BY event_type
     ORDER BY event_type`,
    [tenantId, storeId, startDate, endDate]
  );

  return rows;
}

module.exports = {
  getEventStats,
  getOverview,
  getSalesTrend,
  getTopProducts,
  getOrderStatuses
};
