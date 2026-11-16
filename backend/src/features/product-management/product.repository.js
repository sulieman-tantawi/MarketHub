const pool = require('../../config/database');

// Retrieve products belonging to a specific tenant and store
async function getProducts(tenantId, storeId) {
  const [rows] = await pool.query(
    `SELECT
       id, tenant_id, store_id, sku, title,
       category, price, stock_qty, is_active, created_at
     FROM products
     WHERE tenant_id = ? AND store_id = ?
     ORDER BY id DESC
     LIMIT 50`,
    [tenantId, storeId]
  );

  return rows;
}

module.exports = {
  getProducts
};
