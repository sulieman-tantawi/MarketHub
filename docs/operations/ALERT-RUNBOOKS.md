# MarketHub Database Alert Runbooks

Alerts are diagnostic only. No destructive remediation is automatic.

## slow-queries

**Condition:** Query p95 > 50 ms for 5 minutes

### First three checks

1. Check statement count and current query traffic.
2. Inspect top query digests by total execution time.
3. Inspect execution plans and rows examined.

**Action:** Identify the expensive query and test an indexing or query optimization in staging.

**Recovery:** Verify p95 returns to 50 ms or below under comparable traffic.

## long-transaction

**Condition:** Longest transaction > 60 seconds

### First three checks

1. Inspect information_schema.innodb_trx.
2. Identify the owning application session.
3. Check lock waits and transaction activity.

**Action:** Coordinate with the transaction owner. Shorten transaction scope or batch large operations.

**Recovery:** Verify transaction age returns to 60 seconds or below.

## disk-usage

**Condition:** Database filesystem usage > 85%

### First three checks

1. Check filesystem usage with df -h.
2. Inspect database, backup and binary log sizes.
3. Check retention policies and recent growth.

**Action:** Expand storage or safely remove verified expired backups. Never manually delete MySQL data files or required binary logs.

**Recovery:** Verify filesystem usage returns to 85% or below.

## replica-lag

**Condition:** Replica lag > 30 seconds for 5 minutes

### First three checks

1. Inspect SHOW REPLICA STATUS.
2. Check replication errors and worker activity.
3. Inspect large transactions and replica resource usage.

**Action:** Route freshness-sensitive reads to the primary and investigate replication bottlenecks.

**Recovery:** Verify replication threads are healthy and lag returns to 30 seconds or below.

## replica-failure

**Condition:** Replication unhealthy for 15 seconds

### First three checks

1. Check replica connectivity and container status.
2. Inspect IO and SQL thread states and errors.
3. Verify source identity, GTID and read-only protection.

**Action:** Keep application reads on the primary until the replication fault is diagnosed and corrected.

**Recovery:** Verify replica identity, protection, running threads and zero replication errors.

## high-connections

**Condition:** Connection usage > 90% for 60 seconds

### First three checks

1. Inspect Threads_connected and max_connections.
2. Inspect active and idle sessions.
3. Check application connection pool configuration.

**Action:** Investigate connection leaks and excessive pool sizes before increasing connection limits.

**Recovery:** Verify connection usage returns to 90% or below.

## collector-failure

**Condition:** Collector unavailable for 20 seconds

### First three checks

1. Check the last successful collection timestamp.
2. Inspect sanitized collector error codes.
3. Verify database connectivity and monitor permissions.

**Action:** Restore collector connectivity or configuration without granting unnecessary privileges.

**Recovery:** Verify fresh successful samples and normal collector status.
