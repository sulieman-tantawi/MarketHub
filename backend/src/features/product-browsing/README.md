# Product Browsing Read Routing

## Architecture

- Primary: port 3306, server ID 1.
- Replica: port 3308, server ID 2.
- Primary and replica pool size: 10 each.
- Replica routing is disabled by default.

## Routing Policy

- Product browsing uses a healthy replica.
- Fresh reads use the primary.
- Checkout, payments, authentication and inventory remain on the primary.
- Queries are scoped by tenant and store.
- Only active products are returned.
- Keyset pagination is supported.

## Health Protection

- Both replication threads must be running.
- Read-only and super-read-only must be enabled.
- Reported replication lag must not exceed 2 seconds.
- Health results are cached for 1 second.
- Unhealthy replicas trigger primary fallback.

## Configuration

Use the replica variables in .env.example.
Never commit actual credentials.

The reader account requires SELECT and REPLICATION CLIENT.

## Integration

Import browseProducts from product-browsing.repository.js.

Provide authorized tenantId and storeId values.
Optional arguments: afterId, limit and requireFresh.

The function returns rows and the selected database source.

## Validation Results

1. Replica health validation: PASS.
2. Replica browsing routing: PASS.
3. Primary fresh-read routing: PASS.
4. Matching browsing results: PASS.
5. Tenant/store query isolation: PASS.
6. Keyset pagination boundary: PASS.
7. Simulated excessive replication lag: PASS.
8. Simulated connection failure: PASS.

Total: 8/8 passed.
Database writes: 0.
Actual replication interruption: No.

## Limitations

- Replica reads are eventually consistent.
- Reported lag is approximate.
- Cached health checks do not guarantee freshness.
- Connection acquisition may wait under saturation.
- Failure tests used process-local simulations.
- Query isolation does not replace authorization.
- Both servers run on the same physical host.
- Final storefront integration remains pending.
- Elasticsearch behavior is unchanged.
