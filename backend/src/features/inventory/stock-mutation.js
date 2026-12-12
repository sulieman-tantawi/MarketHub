const MAX_STOCK = 2147483647;

function stockError(message, status) {
  const error = new Error(message);
  error.status = status;
  error.statusCode = status;
  return error;
}

async function mutateStock(connection, data) {
  const {
    tenantId,
    storeId,
    productId,
    quantityChange,
    reason,
    requireActive = false
  } = data;

  if (![tenantId, storeId, productId].every(
    id => Number.isSafeInteger(id) && id > 0
  )) {
    throw stockError('Invalid product or store identity', 400);
  }

  if (
    !Number.isSafeInteger(quantityChange) ||
    quantityChange === 0 ||
    Math.abs(quantityChange) > MAX_STOCK
  ) {
    throw stockError('Invalid quantity change', 400);
  }

  if (
    typeof reason !== 'string' ||
    !reason.trim() ||
    reason.trim().length > 255
  ) {
    throw stockError('Invalid movement reason', 400);
  }

  const [products] = await connection.query(
    `SELECT id, stock_qty, is_active
     FROM products
     WHERE id = ?
       AND tenant_id = ?
       AND store_id = ?
     FOR UPDATE`,
    [productId, tenantId, storeId]
  );

  if (products.length === 0) {
    throw stockError('Product not found in this store', 404);
  }

  const product = products[0];

  if (requireActive && Number(product.is_active) !== 1) {
    throw stockError('Product is unavailable', 409);
  }

  const before = Number(product.stock_qty);
  const after = before + quantityChange;

  if (after < 0) {
    throw stockError(
      'Insufficient stock',
      requireActive ? 409 : 400
    );
  }

  if (!Number.isSafeInteger(after) || after > MAX_STOCK) {
    throw stockError('Stock quantity exceeds allowed range', 400);
  }

  const [updated] = await connection.query(
    `UPDATE products
     SET stock_qty = ?
     WHERE id = ?
       AND tenant_id = ?
       AND store_id = ?`,
    [after, productId, tenantId, storeId]
  );

  if (updated.affectedRows !== 1) {
    throw stockError('Stock update failed', 409);
  }

  const movementType = quantityChange > 0 ? 'IN' : 'OUT';

  const [result] = await connection.query(
    `INSERT INTO inventory_movements
     (tenant_id, store_id, product_id, movement_type,
      quantity_change, quantity_before, quantity_after, reason)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      tenantId,
      storeId,
      productId,
      movementType,
      quantityChange,
      before,
      after,
      reason.trim()
    ]
  );

  return {
    movementId: result.insertId,
    productId,
    quantityBefore: before,
    quantityAfter: after,
    quantityChange
  };
}

module.exports = { mutateStock };
