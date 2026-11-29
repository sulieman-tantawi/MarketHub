const client = require('../../config/elasticsearch');

const INDEX_PREFIX = 'markethub-logs';

async function ensureLogTemplate() {
  await client.indices.putIndexTemplate({
    name: 'markethub-logs-template',
    index_patterns: [`${INDEX_PREFIX}-*`],
    priority: 100,
    template: {
      settings: {
        number_of_shards: 1,
        number_of_replicas: 0
      },
      mappings: {
        dynamic: 'strict',
        properties: {
          '@timestamp': { type: 'date' },
          level: { type: 'keyword' },
          service: { type: 'keyword' },
          request_id: { type: 'keyword' },
          method: { type: 'keyword' },
          endpoint: { type: 'keyword' },
          status_code: { type: 'integer' },
          response_time_ms: { type: 'float' },
          message: { type: 'text' }
        }
      }
    }
  });

  console.log('[LOGGING] Index template ready');
}

module.exports = {
  INDEX_PREFIX,
  ensureLogTemplate
};
