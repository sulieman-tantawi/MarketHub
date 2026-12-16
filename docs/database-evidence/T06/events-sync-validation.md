# Events synchronization and covering index

## Migration 011

Full-scale query: 950 ms to 160 ms (5.94x).
Additional index storage: 1432.83 MiB.
Query results remained identical.

Five alternating insert rounds, 10000 rows each:
- Baseline mean: 67.641 ms.
- Indexed mean: 65.294 ms.
- Baseline median: 61.306 ms.
- Indexed median: 56.802 ms.

Indexed inserts were slower in four of five paired rounds.
Timing variability prevents a reliable write-overhead estimate.

## Migration 012

Transactional queue, persistent progress state,
5000-row batches, one-minute MySQL scheduled event,
atomic recovery and advisory locking.

Validation on markethub_test_restore:

- T01-T06: capture, synchronization, replay and rollback.
- T07-T11: injected failure and successful recovery.
- T12-T13: automatic scheduled synchronization.
- T14-T19: 5100 events processed in two batches.
- T20-T22: out-of-order commits and empty queue.
- T23-T24: second lock denied and successful release.

Result: 24/24 checks passed.

Concurrent transaction evidence (manual terminal test):
Event 44008191 synchronized before event 44008190.
Both were present after the delayed commit.
Pending queue count: 0.
Second connection could not acquire the worker lock.

## Queue write overhead

Five alternating rounds of 10000 inserts:
- Baseline mean: 96.153 ms.
- Queue mean: 169.869 ms.
- Baseline median: 39.151 ms.
- Queue median: 84.252 ms.
- Mean overhead: 76.66%.
- Median overhead: approximately 115.2%.
- Pending rows after rollback: 0.

## Deployment requirements and limitations

- Team approval and migration-number verification.
- Reconcile initial source and target before activation.
- Coordinate installation with paused event writers.
- Enforce append-only source events.
- Restrict direct writes to the partitioned target.
- Verify definer privileges and replication behavior.
- Monitor backlog, oldest pending event and job failures.
- Maximum configured throughput: 5000 rows per minute.
- Duplicate replay assumes immutable event payloads.
- Benchmarks exclude commit latency and production concurrency.
- Scheduled event remains disabled pending deployment.
- Synthetic validation events remain in the test database.
- No shared production schema changes were performed.
