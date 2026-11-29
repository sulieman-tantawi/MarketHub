# Elasticsearch Product Synchronization

## Overview

Synchronizes MarketHub product data from MySQL
to Elasticsearch using the Transactional Outbox
pattern and MySQL triggers.

MySQL remains the source of truth.

## Requirements

- MySQL 8.0
- Elasticsearch 8.15.0
- Kibana 8.15.0
- Node.js
- Docker

## Environment Variables

ELASTICSEARCH_URL=http://127.0.0.1:9200
ELASTICSEARCH_PRODUCT_INDEX=markethub_products

Both variables have local development defaults.

## Setup

1. Install backend dependencies using npm install.
2. Start Elasticsearch and Kibana.
3. Apply migrations/002_product_sync_outbox.sql once.
4. Run npm run sync:products for initial indexing.
5. Run npm run sync:worker.

Avoid product writes during initial setup.
Run only one synchronization worker per shared database.

## Features

- Product index mapping.
- Batch indexing of existing products.
- Automatic INSERT, UPDATE and DELETE synchronization.
- Stock quantity synchronization.
- Persistent transactional outbox.
- Automatic retries with exponential backoff.
- Maximum retry delay of 300 seconds.
- Stable Elasticsearch document identifiers.
- MySQL advisory lock for worker coordination.

## Architecture

MySQL Products
    -> MySQL Triggers
    -> Transactional Outbox
    -> Synchronization Worker
    -> Elasticsearch

## Test Results

- MySQL products: 12018
- Elasticsearch documents: 12018
- Matched products: 12018
- Mismatched products: 0
- Processed events: 6
- Pending events: 0
- Automatic INSERT: PASSED
- Automatic UPDATE: PASSED
- Automatic DELETE: PASSED
- Direct SQL stock synchronization: PASSED
- Failure recovery after five retries: PASSED

## Limitations

- Synchronization is eventually consistent.
- The worker must remain running.
- Elasticsearch is configured for local development.
- Shared deployment requires a central Elasticsearch instance.
- Inventory UI integration testing is pending.
- Full index loss requires a controlled rebuild.
- Processed outbox events require a retention policy.
- Dependency audit warnings require review.
- Search API and search UI are outside this feature.
