const pool = require('../../config/database');

const REVENUE_STATUSES = "'paid','fulfilled','shipped','delivered'";

async function getOverview(tenantId, storeId, startDate, endDate) {
  const [rows] = await pool.query(
    `SELECT
       COUNT(*) AS totalOrders,
       COALESCE(SUM(CASE WHEN status IN (${REVENUE_STATUSES})
         THEN total ELSE 0 END), 0) AS totalRevenue,
       SUM(CASE WHEN status IN (${REVENUE_STATUSES})
         THEN 1 ELSE 0 END) AS revenueOrders,
       COALESCE(AVG(CASE WHEN status IN (${REVENUE_STATUSES})
         THEN total END), 0) AS averageOrderValue
     FROM orders
     WHERE tenant_id = ? AND store_id = ?
       AND created_at >= ? AND created_at < ?`,
    [tenantId, storeId, startDate, endDate]
  );

  return rows[0];
}

async function getSalesTrend(tenantId, storeId, startDate, endDate) {
  const [rows] = await pool.query(
    `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS date,
            COUNT(*) AS orders,
            COALESCE(SUM(total), 0) AS revenue
     FROM orders
     WHERE tenant_id = ? AND store_id = ?
       AND created_at >= ? AND created_at < ?
       AND status IN (${REVENUE_STATUSES})
     GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')
     ORDER BY date ASC`,
    [tenantId, storeId, startDate, endDate]
  );

  return rows;
}

async function getTopProducts(tenantId, storeId, startDate, endDate) {
  const [rows] = await pool.query(
    `SELECT p.id, p.title, p.sku,
            SUM(oi.quantity) AS unitsSold,
            SUM(oi.line_total) AS grossItemSales
     FROM orders o
     JOIN order_items oi ON oi.order_id = o.id
     JOIN products p ON p.id = oi.product_id
     WHERE o.tenant_id = ? AND o.store_id = ?
       AND oi.tenant_id = o.tenant_id
       AND p.tenant_id = o.tenant_id
       AND p.store_id = o.store_id
       AND o.created_at >= ? AND o.created_at < ?
       AND o.status IN (${REVENUE_STATUSES})
     GROUP BY p.id, p.title, p.sku
     ORDER BY unitsSold DESC, grossItemSales DESC
     LIMIT 10`,
    [tenantId, storeId, startDate, endDate]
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

module.exports = {
  getOverview,
  getSalesTrend,
  getTopProducts,
  getOrderStatuses
};
