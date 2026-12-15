# MarketHub Database Evidence

## Environment
MySQL 8.0.46 on Ubuntu WSL.
Performance experiments use an isolated restored database.

## Results
- T01: Ten-query workload and Performance Schema ranking.
- T02: Composite indexing and join-order optimization.
- T06: Range partitioning and partition pruning experiments.
- T07: Scheduled backups and point-in-time recovery.
- T08: Replication, connection pooling and failover.
- T09: Database monitoring, alerts and release management.

## Verified improvements
- Q01 repository: 65.64 ms to 2.999 ms.
- Q08 repository: four successful result-equivalence tests.
- Q08 speedup: 11.87x to 27.20x.
- Full logical restore: 1122.385 seconds.
- Scheduled logical backup: 142 seconds.
- PITR: 30 deleted orders recovered in an isolated sample.

## Limitations
- Partitioning tested on 999,992 sampled events.
- Full-table partition deployment is pending.
- Migration 008 requires approval before deployment.
- Performance measurements are workload-specific.
- Repository tests do not establish full dashboard latency.
- Replication uses separate instances on the same host.
- Final integrated acceptance testing remains pending.
