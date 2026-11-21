const pool = require('../../config/database');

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

async function adjustStock({ tenantId, storeId, productId, quantityChange, reason }) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [products] = await connection.query(
      `SELECT id, stock_qty
       FROM products
       WHERE id = ? AND tenant_id = ? AND store_id = ?
       FOR UPDATE`,
      [productId, tenantId, storeId]
    );

    if (products.length === 0) {
      const error = new Error('Product not found in this store');
      error.status = 404;
      throw error;
    }

    const before = products[0].stock_qty;
    const after = before + quantityChange;

    if (after < 0 || after > 2147483647) {
      const error = new Error('Stock quantity is outside the allowed range');
      error.status = 400;
      throw error;
    }

    await connection.query(
      'UPDATE products SET stock_qty = ? WHERE id = ?',
      [after, productId]
    );

    const movementType = quantityChange > 0 ? 'IN' : 'OUT';

    const [result] = await connection.query(
      `INSERT INTO inventory_movements
       (tenant_id, store_id, product_id, movement_type,
        quantity_change, quantity_before, quantity_after, reason)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        tenantId, storeId, productId, movementType,
        quantityChange, before, after, reason
      ]
    );

    await connection.commit();

    return {
      movementId: result.insertId,
      productId,
      quantityBefore: before,
      quantityAfter: after,
      quantityChange
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = { getInventory, getMovements, adjustStock };
