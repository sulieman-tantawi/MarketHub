# Full-scale integration validation

Date: 2026-12-16
Integration commit: a9f43733ec82b7796c95e7a26226557ffc2f6e58
Database: markethub_test_restore

## Validation results

| Test suite | Result |
|---|---|
| Authentication and monitoring | 9/9 |
| Merchant APIs and isolation | 12/12 |
| Analytics performance | 5/5 |
| Session revocation | 11/11 |
| Merchant order lifecycle | 12/12 |

Total: 49/49 numbered checks passed.

## Analytics optimization

Dataset: 43,999,992 events.

New covering index:
(tenant_id, store_id, occurred_at, event_type)

| Metric | Before | After |
|---|---:|---:|
| Query execution (ms) | 950 | 160 |
| Index scan (ms) | 818 | 48.3 |
| Rows scanned | 281945 | 281079 |
| Index storage (MiB) | 1237.75 | 2670.58 |

Query speedup: 5.94x.
All seven event counts matched.
Index build duration: 273.96 seconds.
Additional index storage: 1432.83 MiB.

Dashboard initial response: 2987.29 ms.
After optimization: 1717.07, 909.42, 803.09,
753.13, 747.13 ms.

Mean: 985.97 ms.
Median: 803.09 ms.
All five requests met the 2000 ms target.

## Checkout and fulfillment

Order: 6000001
Tenant: 1
Store: 1
Product: 2
Quantity: 1
Total: 52.44 ILS

Checkout: 91.35 ms.
Idempotency replay: 4.54 ms.
Replay returned the same order ID.

Verified one order item, one checkout request,
one payment and one inventory movement.

Stock: 648 -> 647.
Cart cleanup completed.

Order lifecycle:
pending -> confirmed -> processing -> shipped -> delivered.

COD payment: unpaid -> captured.
Duplicate delivery, invalid transitions and
cross-store access were rejected.

## Session revocation

Two existing sessions were rejected after disabling
the test customer account. Both remained invalid
after reactivation. A new login succeeded.
Session generation increased from 0 to 2.

## Outstanding integration issues

1. Registration creates an account without a customer
   link. Test account 6 registered and logged in,
   but cart access returned HTTP 403 for both stores.
2. Migration 006 lacks a composite foreign key enforcing
   customer/store consistency. The application lookup
   checks store and tenant consistency.
3. The proposed covering index requires team approval.
4. Partitioned events remain a static copy unless a
   freshness mechanism is implemented.

## Limitations

Tests were performed against the full-scale test database.
No shared database rollout was performed.
Performance measurements are sequential, not load tests.
Additional index write overhead was not measured.
COD was simulated; real electronic payment was not tested.
Results do not constitute final release approval.
