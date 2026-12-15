
const pool = require('../../config/database');
const { mutateStock } = require('../inventory/stock-mutation');

// Retrieve products belonging to a specific tenant and store
async function getProducts(tenantId, storeId) {
  const indexHint = process.env.PRODUCT_INDEX_ENABLED === 'true'
    ? 'FORCE INDEX (idx_products_tenant_store_id)'
    : '';

  const [rows] = await pool.query(
    `SELECT
       id, tenant_id, store_id, sku, title,
       category, price, stock_qty, is_active, created_at
     FROM products ${indexHint}
     WHERE tenant_id = ? AND store_id = ?
     ORDER BY id DESC
     LIMIT 50`,
    [tenantId, storeId]
  );

  return rows;
}

// Verify that the store belongs to the tenant
async function storeBelongsToTenant(tenantId, storeId) {
  const [rows] = await pool.query(
    `SELECT id
     FROM stores
     WHERE id = ? AND tenant_id = ?
     LIMIT 1`,
    [storeId, tenantId]
  );

  return rows.length > 0;
}

// Insert a new product
async function createProduct(product) {
  const {
    tenantId, storeId, sku, title,
    category, price, stockQty, isActive
  } = product;

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [result] = await connection.query(
      `INSERT INTO products
       (tenant_id, store_id, sku, title, category,
        price, stock_qty, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?, NOW())`,
      [tenantId, storeId, sku, title,
       category, price, isActive]
    );

    if (stockQty > 0) {
      await mutateStock(connection, {
        tenantId,
        storeId,
        productId: result.insertId,
        quantityChange: stockQty,
        reason: 'Initial product stock'
      });
    }

    await connection.commit();
    return result.insertId;

  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// Find a product belonging to a specific tenant and store
async function getProductById(tenantId, storeId, productId) {
  const [rows] = await pool.query(
    `SELECT id
     FROM products
     WHERE id = ? AND tenant_id = ? AND store_id = ?
     LIMIT 1`,
    [productId, tenantId, storeId]
  );

  return rows[0] || null;
}

// Update an existing product
async function updateProduct(product) {
  const {
    tenantId, storeId, productId,
    sku, title, category, price, isActive
  } = product;

  const [result] = await pool.query(
    `UPDATE products
     SET sku = ?,
         title = ?,
         category = ?,
         price = ?,
         is_active = ?
     WHERE id = ?
       AND tenant_id = ?
       AND store_id = ?`,
    [
      sku, title, category, price, isActive,
      productId, tenantId, storeId
    ]
  );

  return result.affectedRows;
}

async function deleteProduct(tenantId, storeId, productId) {
  const [result] = await pool.query(
    `UPDATE products
     SET is_active = 0
     WHERE id = ? AND tenant_id = ? AND store_id = ?`,
    [productId, tenantId, storeId]
  );

  return result.affectedRows;
}

module.exports = {
  getProducts,
  storeBelongsToTenant,
  createProduct,
  getProductById,
  deleteProduct,
  updateProduct
};
