const { Client } = require('@elastic/elasticsearch');

const client = new Client({
  node: process.env.ELASTICSEARCH_URL ||
    'http://127.0.0.1:9200',
  requestTimeout: 10000,
  maxRetries: 2
});

module.exports = client;
