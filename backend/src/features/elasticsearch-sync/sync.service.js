const pool = require('../../config/database');
const client = require('../../config/elasticsearch');
const { INDEX_NAME } = require('./product.mapping');

async function syncProduct(productId) {
  const [rows] = await pool.query(
    `SELECT
       CAST(id AS CHAR) AS id,
       tenant_id,
       store_id,
       sku,
       title,
       category,
       price,
       stock_qty,
       is_active,
       created_at
     FROM products
     WHERE id = CAST(? AS UNSIGNED)
     LIMIT 1`,
    [productId]
  );

  if (rows.length === 0) {
    await client.delete({
      index: INDEX_NAME,
      id: String(productId),
      refresh: 'wait_for'
    }, {
      ignore: [404]
    });

    return 'DELETE';
  }

  const product = rows[0];

  await client.index({
    index: INDEX_NAME,
    id: String(product.id),
    refresh: 'wait_for',
    document: {
      id: String(product.id),
      tenant_id: product.tenant_id,
      store_id: product.store_id,
      sku: product.sku,
      title: product.title,
      category: product.category,
      price: Number(product.price),
      stock_qty: Number(product.stock_qty),
      is_active: Number(product.is_active) === 1,
      created_at: product.created_at
    }
  });

  return 'INDEX';
}

module.exports = { syncProduct };
