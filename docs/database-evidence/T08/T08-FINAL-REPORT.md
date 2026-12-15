# MarketHub - T08 Replication and High Availability

## 1. Infrastructure

- Primary: MySQL 8.0.46, server ID 1, port 3306.
- Replica: MySQL 8.4.11, server ID 2, port 3308.
- GTID-based replication enabled.
- ROW-based binary logging.
- Persistent Docker storage.
- Read-only and super-read-only protection enabled.
- Replication restricted to shopdb_full.
- TLS encryption enabled.

## 2. Backup and Replica Initialization

- Compressed seed backup: approximately 2.2 GB.
- Backup duration: 69.665 seconds.
- Replica restore duration: 599.531 seconds.
- Backup integrity and SHA-256 verification passed.

## 3. Data Consistency

- Total verified rows: 71,932,238.
- Ten table counts matched.
- Products: 60,001.
- Orders: 6,000,000.
- Products and orders checksums matched.
- Live insert, update and delete replication passed.
- Measured live visibility duration: 149 ms.

## 4. Replication Lag

Single update:
- Rows affected: 100,000.
- Execution duration: 0.513 seconds.
- Maximum observed lag: 3 seconds.

Batched updates:
- 20 batches of 5,000 rows.
- Execution duration: 2.126 seconds.
- Maximum observed lag: 0 seconds.

Observation window: 60 seconds per experiment.
These were burst workloads, not sustained 60-second loads.

## 5. Read-after-write Consistency

Before GTID synchronization:
- Attempts: 1,000.
- Stale reads: 995.
- Average read latency: 0.514 ms.

After GTID synchronization:
- Attempts: 1,000.
- Stale reads: 0.
- Average read and wait latency: 11.906 ms.

## 6. Failover

Asynchronous replication:
- Confirmed orders: 441.
- Recovered confirmed orders: 441.
- Observed confirmed-order loss: 0.
- Detection: 193 ms.
- Measured RTO: 593 ms.

Semi-synchronous replication:
- Confirmed orders: 431.
- Recovered confirmed orders: 431.
- Observed confirmed-order loss: 0.
- Detection: 295 ms.
- Measured RTO: 670 ms.

Tests used isolated Docker instances and synthetic orders.
Results do not guarantee zero data loss in other failures.

## 7. Connection Pool Benchmark

Median throughput:
- No pool: 2167.08 queries/second.
- Pool 5: 24784.33 queries/second.
- Pool 10: 28614.93 queries/second.
- Pool 20: 25702.78 queries/second.

Pool 10 delivered the highest measured throughput.
Speedup compared with no pool: 13.20x.

The existing primary pool size of 10 was retained.

## 8. Application Read Routing

Branch: feature/replica-read-routing
Commit: e31bab2

- Optional replica connection pool.
- Health-aware product browsing.
- Primary fallback on supported connection failures.
- Primary fallback on excessive reported replication lag.
- Primary routing for fresh reads.
- Tenant and store query scoping.
- Active product filtering.
- Keyset pagination.

Validation: 8/8 tests passed.
Database writes during routing tests: 0.

## 9. Final Verification

Date: 2026-12-14

- Replica IO thread: Running.
- Replica SQL thread: Running.
- Reported replication lag: 0 seconds.
- Last IO error number: 0.
- Last SQL error number: 0.
- GTID auto-position: Enabled.
- Persistent replication filter installed and validated.
- Reader privileges verified.
- Read-only protection verified.

## 10. Limitations and Pending Work

- Both main servers share one physical host.
- Failover tests were isolated single-trial experiments.
- Failover RTO excludes full application recovery.
- Reported replication lag has limited precision.
- Replica health checks do not guarantee fresh reads.
- Routing failure tests used process-local simulations.
- Query isolation does not replace authorization.
- Final storefront integration remains pending.
- Controlled restart verification remains pending.
- Security hardening remains deferred.
- TLS server certificate verification is not enabled.
- Persistent configuration must be restored if the
  replica container is recreated.
- Replication requires manual startup after restart
  because skip-replica-start is enabled.

## 11. Evidence

See the evidence files in this directory.

Use lag-large-valid.tsv and lag-batched-valid.tsv
for replication lag analysis.

The earlier lag-large-update.tsv and
lag-batched-update.tsv contain invalid measurements
and must not be used for final analysis.
