# Connection Pool Benchmark

## Environment
- Database: shopdb_full
- Server ID: 1
- Requests per run: 1000
- Concurrent workers: 20
- Rounds per configuration: 3
- Total requests: 12000
- Total errors: 0

## Median Results

| Pool Size | QPS | Average ms | P95 ms |
|---|---:|---:|---:|
| None | 2167.08 | 9.185 | 14.558 |
| 5 | 24784.33 | 0.787 | 1.206 |
| 10 | 28614.93 | 0.676 | 0.950 |
| 20 | 25702.78 | 0.744 | 1.276 |

## Engineering Decision
Retain connectionLimit=10.

## Improvements Compared to No Pool
- Throughput: 13.20x
- Average latency reduction: 92.64%
- P95 latency reduction: 93.47%
- Error rate: 0%

## Limitations
Short-duration local primary-key read workload.
Results do not represent all application queries.
Concurrent external database activity was not isolated.

## Status
PASS
