require('dotenv').config();

const pool = require('../src/config/database');
const client = require('../src/config/elasticsearch');

const {
  INDEX_NAME,
  ensureProductIndex
} = require('../src/features/elasticsearch-sync/product.mapping');

const BATCH_SIZE = 500;

async function syncProducts() {
  await ensureProductIndex();

  let lastId = '0';
  let totalIndexed = 0;

  while (true) {
    const [products] = await pool.query(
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
       WHERE id > CAST(? AS UNSIGNED)
       ORDER BY products.id ASC
       LIMIT ?`,
      [lastId, BATCH_SIZE]
    );

    if (products.length === 0) break;

    const operations = products.flatMap(product => [
      {
        index: {
          _index: INDEX_NAME,
          _id: String(product.id)
        }
      },
      {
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
    ]);

    const result = await client.bulk({
      operations
    });

    if (result.errors) {
      const failed = result.items.filter(
        item => item.index?.error
      );

      console.error(
        'Failed documents:',
        JSON.stringify(failed.slice(0, 5), null, 2)
      );

      throw new Error('Bulk indexing failed');
    }

    totalIndexed += products.length;
    lastId = products[products.length - 1].id;

    console.log(`Indexed: ${totalIndexed} products`);
  }

  await client.indices.refresh({
    index: INDEX_NAME
  });

  const result = await client.count({
    index: INDEX_NAME
  });

  const [[mysqlResult]] = await pool.query(
    'SELECT COUNT(*) AS total FROM products'
  );

  console.log('\n===== SYNC RESULTS =====');
  console.log('MySQL products:', mysqlResult.total);
  console.log('Indexed this run:', totalIndexed);
  console.log('Elasticsearch products:', result.count);

  if (Number(mysqlResult.total) !== result.count) {
    throw new Error('Product counts do not match');
  }

  console.log('Product counts match successfully!');
}

(async () => {
  try {
    await syncProducts();
  } catch (error) {
    console.error('Sync failed:', error.message);
    process.exitCode = 1;
  } finally {
    await Promise.allSettled([
      pool.end(),
      client.close()
    ]);
  }
})();
