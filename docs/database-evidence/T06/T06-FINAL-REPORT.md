# MarketHub - T06 Partitioning and Sharding

## 1. Environment

- MySQL 8.0.46 on Ubuntu WSL.
- InnoDB buffer pool: 1 GiB.
- Original events table: 43,999,992 rows.
- Isolated schema: markethub_partition_lab.
- Production schema remained unchanged.
- Lab writes excluded from binary logging.

## 2. Experimental Design

Two tables were created using identical data:

- events_baseline
- events_partitioned

Each table contains 999,992 rows sampled from
10 separated ID ranges across the original table.

Both tables use PRIMARY KEY (id, occurred_at).
Neither table has secondary indexes.

The partitioned table uses RANGE COLUMNS
partitioning on occurred_at.

Actual partition distribution:

- p2024: 200,000 rows.
- p2025: 400,000 rows.
- p2026: 399,992 rows.
- p_future: 0 rows.

Both tables produced checksum 1489454470.

## 3. Read Performance

Five measured executions per query per table,
following warm-up executions.

Execution order alternated between tables.
Reported results are median client-observed times.

| Query | Baseline ms | Partitioned ms | Speedup |
|---|---:|---:|---:|
| Single year | 116.763 | 53.012 | 2.203x |
| Single month | 121.506 | 27.473 | 4.423x |
| Tenant and date | 114.920 | 53.210 | 2.160x |
| Cross year | 117.462 | 80.602 | 1.457x |
| Tenant only | 89.615 | 101.304 | 0.885x |

All five query results matched.

Best measured latency reduction: 77.39%.

The tenant-only query experienced a 13.04%
latency increase because no partitions were pruned.

## 4. Partition Pruning

Verified using EXPLAIN and EXPLAIN ANALYZE.

| Query | Partitions accessed | Actual rows scanned |
|---|---|---:|
| Single year | p2025 | 400000 |
| Single month | p2024 | 200000 |
| Tenant and date | p2025 | 400000 |
| Cross year | p2024,p2025 | 600000 |
| Tenant only | All | 999992 |

The baseline scanned 999,992 rows for each query.

## 5. Storage Cost

Initial estimated InnoDB data sizes:

- Baseline: 97.69 MiB.
- Partitioned: 98.77 MiB.
- Estimated storage overhead: 1.11%.

These are metadata estimates, not exact disk usage.

## 6. Write Cost

Five insertion trials per table.
Each trial inserted 10,000 rows and rolled back.

- Baseline median: 40.796 ms.
- Partitioned median: 45.624 ms.
- Measured insertion overhead: 11.84%.

Commit and rollback durations were excluded.

All rollback checks passed.
Both tables retained 999,992 rows.
Final checksums matched the initial checksums.

## 7. Tenant Distribution

- Total tenants: 180.
- Total sampled events: 999,992.
- Largest tenant: 120,584 events (12.06%).

The dataset exhibits significant tenant skew.

## 8. Sharding Strategy Simulation

Four simulated shards.
Ideal distribution: 249,998 events per shard.

| Strategy | Shard 0 | Shard 1 | Shard 2 | Shard 3 |
|---|---:|---:|---:|---:|
| Range | 740200 | 158790 | 70156 | 30846 |
| Hash | 214640 | 317877 | 237846 | 229629 |
| Load-aware | 249716 | 250091 | 250097 | 250088 |

Maximum overload relative to ideal:

- Range: 196.08%.
- Hash: 27.15%.
- Load-aware directory: 0.04%.

Maximum-to-minimum load ratio:

- Range: 23.997x.
- Hash: 1.481x.
- Load-aware directory: 1.002x.

The load-aware strategy assigns each tenant,
in descending event-count order, to the
currently least-loaded shard.

All strategies preserve tenant-level placement.

## 9. Architecture Decision

Retain the existing shared-schema architecture
for the current MarketHub implementation.

Consider date-based partitioning for large
event tables when date-filtered workloads
justify the maintenance and write overhead.

Evaluate secondary indexes before adopting
production partitioning.

For future horizontal scaling, consider
tenant-based load-aware directory sharding.

This strategy requires routing metadata,
monitoring and periodic rebalancing.

## 10. Limitations

- Experiments used a sample of approximately
  one million rows, not the full events table.
- Sampling used separated ID ranges.
- Both tables used the same modified composite
  primary key, unlike the production table.
- No secondary index alternatives were benchmarked.
- Composite primary keys do not enforce
  uniqueness of id alone.
- Measurements used warmed data without
  controlled cold-cache experiments.
- Other server workloads were not isolated.
- Write timings exclude commit and rollback.
- Write trials targeted one date partition.
- Sharding was a row-distribution simulation,
  not a distributed database deployment.
- Event counts are a proxy for shard load,
  not measured CPU, I/O or request throughput.
- Consistent hashing and resharding costs
  were not experimentally evaluated.
- Production partitioning and sharding
  were intentionally not applied.

## 11. Evidence

- environment.txt
- data-distribution.txt
- lab-creation.txt
- query-benchmark.txt
- query-benchmark-summary.tsv
- write-and-sharding.txt

## Full-scale validation

- Dataset: 43,999,992 events.
- Original query: 12,468 ms.
- Partitioned query: 5,004 ms.
- Partitioned query with covering index: 157 ms.
- Combined speedup: 79.41x.
- Combined latency reduction: 98.74%.
- Matching events: 281,945 across seven event types.
- Single-year pruning: p2026.
- Cross-year pruning: p2025,p2026.

Measurements are individual executions, not medians.
The experiment uses an isolated restored database.
Production deployment and application integration remain pending.
