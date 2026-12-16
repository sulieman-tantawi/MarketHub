# Full Dataset Elasticsearch and Kibana Validation

## Environment

- Integration commit: f9dbabd9b1a02aac2081a422340e2bf53dd606fd
- MySQL: 8.0.46
- Database: markethub_test_restore
- Product index: markethub_products_final_validation
- Backend: loopback port 5025
- Elasticsearch: loopback port 9200
- Kibana: loopback port 5601
- Replica routing disabled during this validation.

## Full Dataset Indexing

- MySQL products: 60,001
- Elasticsearch documents: 60,001
- Indexed documents: 60,001
- Full indexing wall time: 3.976 seconds
- Failed shards: 0
- Existing product indices preserved.

Document counts matched. This is not a complete
field-by-field reconciliation of all documents.

## Transactional Outbox

- Initial pending events: 36
- Initial processed events: 2
- Processed after backlog recovery: 38
- Remaining pending events: 0
- Product 2 stock matched: 612
- Product 2 price matched: 52.44
- Exclusive worker lock acquired.

## Automatic Synchronization and Recovery

Product 2 title was temporarily modified in the test database.

- Event 57 was automatically queued.
- Worker startup used an unavailable local Elasticsearch endpoint.
- Connection failure was observed.
- Event 57 remained pending.
- Normal worker configuration was restored.
- Event 57 was automatically processed.
- Elasticsearch reflected the modified title.
- Original product title was restored.
- Event 58 synchronized the restoration.
- Final processed events: 40
- Final pending events: 0
- Product stock remained unchanged at 612.
- Final indexed documents: 60,001.

This demonstrates durable outbox recovery after worker
startup failure. It does not independently demonstrate
in-process retry or backoff during an established connection
failure. Attempts remained zero.

## Centralized Logging

Three explicit HTTP requests were correlated with Elasticsearch
documents using unique request IDs.

- Health: HTTP 200, INFO, 0.49 ms
- Readiness: HTTP 200, INFO, 1.43 ms
- Unmatched route: HTTP 404, WARN, 1.37 ms
- Log delivery: 3/3
- Failed search shards: 0

## Kibana

- Saved objects imported: 3
- Import errors: 0
- Import warnings: 0
- Dashboard visually verified.
- Time range: Last 24 hours
- Total requests: 5
- Average response time: 1.87 ms
- HTTP 200 requests: 4
- HTTP 404 requests: 1
- Recent logs displayed: 5
- Seven dashboard panels displayed.
- Final backend readiness: ready

The HTTP 404 was intentionally generated for validation.
These lightweight requests are not marketplace performance
benchmark results.

## Limitations and Deployment Notes

- Elasticsearch and Kibana security are disabled in this
  local validation environment.
- Authentication and transport security are required
  before external deployment.
- Logging uses a bounded in-memory queue of 5,000 records.
- Process crashes or queue overflow can cause log loss.
- The product synchronization worker is a separate process.
- Full indexing does not independently remove stale documents
  from an existing index.
- No shared database migrations were applied.
- No shared product index was rebuilt.
- No shared Elasticsearch service was stopped.
- Storefront search integration requires final verification
  after the remaining team integration.
- Runtime retry, HTTP 5xx logging and outage log recovery
  were not independently exercised in this validation.

## Conclusion

Full product indexing, existing outbox processing,
automatic product update synchronization, recovery after
worker startup failure, HTTP log correlation and Kibana
dashboard visualization passed on the full restored dataset.
