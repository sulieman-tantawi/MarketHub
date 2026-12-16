# T08 - Pre-final Replica Routing Validation

## Integration version

f9dbabd9b1a02aac2081a422340e2bf53dd606fd

Original routing implementation: e31bab2.

## Infrastructure verification

- Primary: MySQL 8.0.46, server ID 1.
- Replica: MySQL 8.4.11, server ID 2.
- Replicated database: shopdb_full.
- GTID auto-position enabled.
- Primary GTID range 1-2182 present on replica.
- Replica IO thread: running.
- Replica SQL thread: running.
- Replication lag: 0 seconds.
- IO and SQL errors: 0.
- Replica read_only and super_read_only enabled.
- Replication TLS enabled.
- Server certificate verification disabled.

These observations describe the captured snapshot,
not a continuous availability guarantee.

## Routing implementation

The integrated browsing repository matches the
original implementation.

- Tenant and store scoped SELECT queries.
- Active products only.
- Keyset pagination.
- Validated integer parameters.
- Maximum page size: 100.
- Primary routing for requireFresh requests.
- Replica health cache: 1 second.
- Maximum accepted replication lag: 2 seconds.
- Primary fallback for recognized connection errors.
- Replica connection pool: 10 connections.
- Explicit replica connection settings required.
- Expected source server ID checked.

## Pending integration

The browsing repository currently has no application
route or service consumer. References exist in the
repository, documentation and tests.

The final storefront integration is pending.

The validation backend uses markethub_test_restore,
while the replica serves shopdb_full.

Replica routing therefore remains disabled.

The shared database has not received the complete
proposed migration set.

## Release checklist

1. Complete remaining storefront integration.
2. Review and approve shared database migrations.
3. Verify primary and replica schema compatibility.
4. Verify source UUID and replicated database identity.
5. Configure least-privilege replica credentials.
6. Connect the browsing route to the repository.
7. Verify actual HTTP read routing and tenant isolation.
8. Verify fresh reads and connection failure fallback.
9. Verify replication lag and final application performance.

## Conclusion

Replication infrastructure is healthy at the captured
snapshot. Routing code is present in the integration
branch. End-to-end storefront routing is not yet verified.

No shared database writes or replication configuration
changes were performed during this review.
