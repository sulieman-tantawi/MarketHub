const client = require('../../config/elasticsearch');

const INDEX_NAME = process.env.ELASTICSEARCH_PRODUCT_INDEX ||
  'markethub_products';

const mapping = {
  dynamic: 'strict',
  properties: {
    id: { type: 'keyword' },
    tenant_id: { type: 'long' },
    store_id: { type: 'long' },
    sku: { type: 'keyword' },
    title: {
      type: 'text',
      fields: {
        keyword: { type: 'keyword' }
      }
    },
    category: { type: 'keyword' },
    price: {
      type: 'scaled_float',
      scaling_factor: 100
    },
    stock_qty: { type: 'integer' },
    is_active: { type: 'boolean' },
    created_at: { type: 'date' }
  }
};

async function ensureProductIndex() {
  const exists = await client.indices.exists({
    index: INDEX_NAME
  });

  if (!exists) {
    await client.indices.create({
      index: INDEX_NAME,
      settings: {
        number_of_shards: 1,
        number_of_replicas: 0
      },
      mappings: mapping
    });

    console.log('Product index created:', INDEX_NAME);
  } else {
    console.log('Product index already exists:', INDEX_NAME);
  }
}

module.exports = {
  INDEX_NAME,
  ensureProductIndex
};
