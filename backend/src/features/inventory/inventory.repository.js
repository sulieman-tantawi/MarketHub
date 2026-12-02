const pool = require('../../config/database');
const { mutateStock } = require('./stock-mutation');

async function getInventory(tenantId, storeId) {
  const [rows] = await pool.query(
    `SELECT id, sku, title, category, price, stock_qty, is_active
     FROM products
     WHERE tenant_id = ? AND store_id = ?
     ORDER BY title ASC`,
    [tenantId, storeId]
  );
  return rows;
}

async function getMovements(tenantId, storeId, productId = null) {
  const params = [tenantId, storeId];
  let sql = `
    SELECT m.id, m.product_id, p.title AS product_title,
           p.sku, m.movement_type, m.quantity_change,
           m.quantity_before, m.quantity_after,
           m.reason, m.created_at
    FROM inventory_movements m
    JOIN products p ON p.id = m.product_id
    WHERE m.tenant_id = ? AND m.store_id = ?
  `;

  if (productId !== null) {
    sql += ' AND m.product_id = ?';
    params.push(productId);
  }

  sql += ' ORDER BY m.created_at DESC, m.id DESC LIMIT 100';

  const [rows] = await pool.query(sql, params);
  return rows;
}

async function adjustStock(data) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const result = await mutateStock(connection, data);

    await connection.commit();

    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = { getInventory, getMovements, adjustStock };
