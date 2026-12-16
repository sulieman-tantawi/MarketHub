# T01 - Full Dataset Pre-Final Performance Validation

## Environment

- Application commit: 85cdc0c79db74ca67d63c7738a966704f7a789ee
- MySQL: 8.0.46
- Database: markethub_test_restore
- Full restored dataset
- Sequential local HTTP benchmark
- 30 measured requests and 5 warmups per scenario

## HTTP Performance

| Scenario | Median (ms) | P95 (ms) |
|---|---:|---:|
| Merchant Products | 2.90 | 3.66 |
| Inventory Summary | 4.40 | 5.49 |
| Inventory Movements | 2.39 | 3.12 |
| Merchant Dashboard | 660.07 | 703.94 |
| Merchant Orders | 2.70 | 4.29 |
| Customer Order History | 1.82 | 2.65 |
| Customer Checkout COD | 16.94 | 31.58 |

All 245 measured and warmup requests succeeded.
Checkout timing excludes cart and quote preparation.

## Reference Workload Execution Plans

| Query | Actual ms | Main execution cost |
|---|---:|---|
| Q08 | 36767 | Inefficient join order |
| Q10 | 13756 | Full scan of approximately 44M events |
| Q05 | 849 | Repeated dependent payment subqueries |
| Q07 | 417 | Payment lookups and daily aggregation |
| Q01 | 56.4 | Reverse primary index scan |
| Q06 | 47.2 | Range scan and temporary aggregation |
| Q03 | 14.1 | Recent-order index access |
| Q02 | 12.6 | Inventory title sorting |
| Q04 | 0.092 | Customer lookup and sorting |
| Q09 | 0.0829 | Small primary index range scan |

These are reference SQL forms executed on the current
restored schema, not a historical pre-index database.

## Optimization Evidence

- Q01: 56.4 ms to 0.766 ms using the composite index.
- Q01 index rows scanned: 57508 to 50.
- Q08: 36767 ms to 1149 ms using STRAIGHT_JOIN.
- Q08 starts from 38317 date-scoped orders instead of
  producing approximately 1.73M intermediate item rows.
- Q10: original tenant query 13756 ms; partitioned
  store query 189 ms with a covering index.
- Q10 partition pruning selects p2026.
- Q10 comparison uses different tenant/store scopes.
- These plan comparisons are individual executions.

## Current Q05 Verification

The current application query includes four financial
aggregates and additional payment ownership predicates.

- EXPLAIN ANALYZE: 1085 ms.
- Orders scanned: 38317.
- Each dependent payment subquery: 112451 loops.
- Benchmark executions: 35.
- Mean SQL execution time: 377.7575 ms.
- Verified rows examined: 6649440 total, 189984 per call.
- Verified rows returned: 35.

The original ranking output contained inconsistent Q05
row counters. Verified rankings were independently
recomputed from the original before/after snapshots.

Use the verified-ranking.tsv files as authoritative.
Original top10 files are retained for audit purposes.

## Performance Schema Coverage

The historical reference workload contains ten ranked
SQL statements and corresponding execution plans.

The current read workload recorded seven changed
digests; checkout recorded three changed digests.

Prepared statement instrumentation separately recorded:

- 40 active prepared instances.
- 25 distinct SQL statements.
- 1897 cumulative executions.
- Zero lost prepared statements.

Prepared statement counters are cumulative, not
benchmark-window deltas. They are not combined with
digest deltas into a single ranking.

## Checkout Integrity

- 35 new orders and 35 corresponding payment records.
- 35 purchased units.
- Total order amount: 1835.40 ILS.
- Payment records: COD, unpaid.
- Stock decreased from 647 to 612.
- Zero invalid totals, quantities or payment links.
- Zero broken inventory chains.
- Zero incomplete or invalid idempotency records.

The inventory and idempotency audit includes one
earlier checkout, giving 36 total records.

## Limitations

- Sequential local API measurements, not browser timings.
- No concurrent load or throughput claims.
- Storefront and search are outside this benchmark.
- Prepared statement counters have a different scope.
- EXPLAIN ANALYZE adds instrumentation overhead.
- HTTP success alone does not validate every read payload.
- Inventory movements have no direct order foreign key.
- No shared database changes or production deployment.

## Reproduction

Use the manifests, benchmark script, original snapshots,
verified rankings and execution-plan SQL in this directory.

Run checkout benchmarks only against an approved restored
test database. Checkout benchmarks consume inventory and
create orders, payments and movement records.

Historical ranking and reference SQL remain in the
parent T01 directory.
