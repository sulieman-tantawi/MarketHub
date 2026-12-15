# Application-level partitioning validation

Dataset: 43,999,992 events.
Tenant: 1.
Store: 1.
Period: August 2026.

| Measurement | Result |
|---|---:|
| Original repository query | 18356.35 ms |
| Optimized repository query | 1589.79 ms |
| Speedup | 11.55x |
| Dashboard service | 1395.08 ms |
| Result equivalence | PASS |
| Dashboard integration | PASS |

Single-run measurements on the restored test database.
The partitioned table is a static test copy.
The feature is disabled by default.
Production synchronization and authorization integration
require team approval.
Dashboard service timing excludes HTTP and browser rendering.
