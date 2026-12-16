# T06 - Full Dataset Event Synchronization

## Environment

- Application commit: 85cdc0c
- MySQL: 8.0.46
- Database: markethub_test_restore
- Migrations 011 and 012 previously applied
- Validation date: 2026-12-16

## Full Dataset Reconciliation

Forward and reverse reconciliation was performed
using 45 ID ranges within a consistent read-only
transaction snapshot.

| Metric | Result |
|---|---:|
| Source rows | 44005099 |
| Target rows | 44005099 |
| Maximum ID in both tables | 44008191 |
| Missing rows | 0 |
| Mismatched rows | 0 |
| Orphan rows | 0 |
| Source rows outside checked range | 0 |
| Target rows outside checked range | 0 |
| Pending queue | 0 |

All reconciliation checks passed.

The comparison included event ownership, session,
event type, product, order, device, country,
JSON properties and occurrence timestamp.

## Automatic Synchronization

A new synthetic page_view event was inserted
into the restored test database.

| Metric | Result |
|---|---:|
| Test event ID | 44008192 |
| Queue entries before activation | 1 |
| Target rows before activation | 0 |
| Source rows after activation | 1 |
| Target rows after activation | 1 |
| Matching event rows | 1 |
| Pending queue after execution | 0 |
| Processed counter delta | 1 |
| Final cumulative processed rows | 5111 |

Scheduler enabled: 2026-12-16 23:42:34.041
Last observed execution: 2026-12-16 23:43:37
Observation window: 75 seconds.

The event was synchronized automatically without
a manual procedure call.

The final last_batch_rows value was zero because
the last observed batch was empty.

## Previous Validation

The parent T06 evidence includes 24 successful
synchronization checks covering batching, replay,
rollback, recovery, locking and scheduler execution.

Index storage and write-cost measurements are
documented separately in the parent directory.

## Operational Status

- Source enqueue trigger installed.
- Synchronization procedure installed.
- Scheduler interval: one minute.
- Maximum batch size: 5000 events.
- Global event scheduler: ON.
- Synchronization job: DISABLED after validation.
- Partitioned analytics enabled in test application.

## Limitations and Deployment Requirements

The reconciliation describes the captured snapshot.
It does not guarantee equality under future writes.

The synchronization mechanism assumes append-only
source events and immutable event payloads.

The scheduler remains disabled pending approved
integration and deployment configuration.

Before shared database activation, reconcile existing
events with writers paused, review definer privileges,
replication filters, queue backlog and failure recovery.

Background scheduler sessions may generate binary logs
independently of the initiating session.

Synthetic validation events remain in the restored
test database.

No shared database migration or scheduler activation
was performed during this validation.

The later integration commit f9dbabd introduces
Elasticsearch and centralized logging without changes
to the existing migration SQL files.
