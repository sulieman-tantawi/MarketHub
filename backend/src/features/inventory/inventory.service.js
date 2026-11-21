const repository = require('./inventory.repository');
const pool = require('../../config/database');

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function positiveId(value, name) {
  const number = Number(value);

  if (!Number.isSafeInteger(number) || number <= 0) {
    throw httpError(`Invalid ${name}`);
  }

  return number;
}

async function validateStore(tenantId, storeId) {
  const [rows] = await pool.query(
    'SELECT id FROM stores WHERE id = ? AND tenant_id = ?',
    [storeId, tenantId]
  );

  if (rows.length === 0) {
    throw httpError('Store not found for this tenant', 404);
  }
}

async function listInventory(query) {
  const tenantId = positiveId(query.tenantId, 'tenantId');
  const storeId = positiveId(query.storeId, 'storeId');

  await validateStore(tenantId, storeId);

  const products = await repository.getInventory(tenantId, storeId);

  return {
    summary: {
      totalProducts: products.length,
      totalUnits: products.reduce((sum, p) => sum + p.stock_qty, 0),
      lowStock: products.filter(p => p.stock_qty > 0 && p.stock_qty <= 10).length,
      outOfStock: products.filter(p => p.stock_qty === 0).length
    },
    products
  };
}

async function listMovements(query) {
  const tenantId = positiveId(query.tenantId, 'tenantId');
  const storeId = positiveId(query.storeId, 'storeId');
  const productId = query.productId == null || query.productId === ''
    ? null
    : positiveId(query.productId, 'productId');

  await validateStore(tenantId, storeId);

  return repository.getMovements(tenantId, storeId, productId);
}

async function adjustStock(body) {
  const tenantId = positiveId(body.tenantId, 'tenantId');
  const storeId = positiveId(body.storeId, 'storeId');
  const productId = positiveId(body.productId, 'productId');

  const quantityChange = Number(body.quantityChange);

  if (
    !Number.isSafeInteger(quantityChange) ||
    quantityChange === 0 ||
    Math.abs(quantityChange) > 2147483647
  ) {
    throw httpError('quantityChange must be a non-zero integer');
  }

  const reason = typeof body.reason === 'string'
    ? body.reason.trim()
    : '';

  if (!reason || reason.length > 255) {
    throw httpError('Reason is required (maximum 255 characters)');
  }

  await validateStore(tenantId, storeId);

  return repository.adjustStock({
    tenantId, storeId, productId, quantityChange, reason
  });
}

module.exports = { listInventory, listMovements, adjustStock };
