# MarketHub — T07: Backup and Recovery

Date: December 14, 2026
Status: Planned implementation and laboratory tests completed

## 1. Environment

- Primary database: shopdb_full
- Database engine: MySQL 8.0.46 / InnoDB
- Primary server ID: 1
- Environment: Ubuntu WSL
- Dataset baseline: 71,932,236 rows
- Physical recovery laboratory: MySQL 8.4.11
- Physical backup tool: Percona XtraBackup 8.4

## 2. Logical Backup and Restore

A consistent logical backup was created using mysqldump
with transaction-based snapshotting and gzip compression.

Results:

| Metric | Result |
|---|---|
| Backup duration | 75.324 seconds |
| Compressed size | Approximately 2.2 GiB |
| GZIP integrity | PASS |
| SHA-256 verification | PASS |
| Restore duration | 1122.385 seconds |
| Restored database size | 8.1 GiB |
| Restore target | markethub_test_restore |
| Original database preserved | YES |

Restored table counts and selected business metrics
were verified against the source dataset.

The restore was performed in a separate schema on the
same server, not on an independent disaster recovery host.

## 3. Durability Configuration

| Setting | Value |
|---|---|
| GTID mode | ON |
| Binary logging | ON |
| Binary log format | ROW |
| Binary log row image | FULL |
| Binary log retention | 30 days |
| innodb_flush_log_at_trx_commit | 1 |
| innodb_doublewrite | ON |
| sync_binlog | 1 |

These settings support transaction durability and
point-in-time recovery.

## 4. Point-in-Time Recovery

A controlled destructive transaction was reproduced
in an isolated laboratory database.

- Base dataset: 100 orders.
- Additional committed orders: 20.
- Accidental deletion: 30 orders.
- Later valid transactions: 10 orders.

Recovery coordinates:

| Boundary | Position |
|---|---|
| Binary log | mysql-bin.000004 |
| Backup position | 198 |
| Bad transaction start | 1124 |
| Bad transaction end | 2348 |
| Final position | 2964 |

The base backup was restored into a separate schema.
Binary logs were replayed up to the beginning of the
destructive transaction.

Results:

- Recovered orders: 120.
- Recovered amount: 72600.00.
- Recovered checksum: 1537004708.
- PITR duration: 0.652 seconds.
- Verification: PASS.

## 5. Selective Recovery

The 30 accidentally deleted orders were recovered
from the reconstructed database.

The 10 later valid orders were preserved.

| Metric | Result |
|---|---|
| Recovered deleted orders | 30 |
| Preserved later orders | 10 |
| Final order count | 130 |
| Final amount | 85150.00 |
| Selective recovery duration | 0.086 seconds |
| Later transaction integrity | PASS |

## 6. Physical and Incremental Backup

Physical backup and incremental recovery were tested
using Percona XtraBackup in an isolated MySQL 8.4 lab.

| Backup | Approximate size |
|---|---|
| Full physical backup | 78 MiB |
| Incremental backup | 2.3 MiB |
| Prepared backup | 98 MiB |

Approximate incremental size reduction: 97.05%.

Checkpoint continuity:

| Checkpoint | From LSN | To LSN |
|---|---:|---:|
| Full | 0 | 29791324 |
| Incremental | 29791324 | 29791524 |
| Prepared | 0 | 29791524 |

The incremental last LSN was 29803321.

The original backup files were preserved.
Preparation and incremental merging were performed
on working copies.

Recovery results:

- Restored server ID: 202.
- Restored orders: 230.
- Total amount: 265650.00.
- Orders checksum: 1236747098.
- Recovered orders checksum: 1537004708.
- Physical restore and startup: 3.763 seconds.
- Full and incremental recovery: PASS.

These results represent a small laboratory workload,
not production-scale physical recovery performance.

## 7. Automated Backup

A dedicated backup account was configured with
backup-related privileges.

Authentication uses mysql_config_editor.
Passwords are not embedded in the backup script.

Script:

    ~/markethub-ops/backup-shopdb.sh

Schedule:

    0 2 * * *

The automated backup system includes:

- Daily full logical backups.
- GZIP compression.
- SHA-256 integrity verification.
- Binary log recovery coordinates.
- Concurrent execution protection using flock.
- Temporary backup directories.
- Publication only after successful verification.
- Seven-day automated backup retention.
- Execution logs.
- Restricted local file permissions.

First full execution:

- Duration: 142 seconds.
- Backup size: approximately 2.2 GiB.
- Binary log: binlog.000105.
- Position: 667114.
- Integrity verification: PASS.

## 8. Automation and Retention Testing

| Test | Result |
|---|---|
| Expired backup removal | PASS |
| Recent backup preservation | PASS |
| Latest backup preservation | PASS |
| Incomplete backup preservation | PASS |
| Manual backup preservation | PASS |
| Actual cron probe execution | PASS |
| Original crontab restoration | PASS |

Retention was tested against synthetic directories
using the actual retention logic.

Cron successfully executed a scheduled probe.
The full backup was tested manually in a cron-like
environment. Its first unattended 02:00 execution
has not yet been observed.

## 9. Independent Backup Copy

An additional verified backup was copied to an
external storage device.

Destination:

    E:\Sulieman\MarketHub_Backups\shopdb_full_20261214_215125

Results:

- Backup size: approximately 2.2 GiB.
- Copy and verification duration: 309 seconds.
- SHA-256 verification: PASS.
- GZIP integrity: PASS.
- Original backup preserved: YES.

The external copy contains the database dump,
checksum manifest, recovery coordinates and metadata.

This is a one-time independent copy, not an
automated offsite backup service.

## 10. RPO and RTO

Recovery Point Objective (RPO):

- Daily snapshot policy: approximately 24 hours
  under successful uninterrupted scheduling.
- PITR objective: minutes or better when all
  required binary logs remain available.
- Laboratory PITR: exact tested transaction
  boundary recovered successfully.
- External-device-only recovery: limited to the
  age of the last independent backup.

Recovery Time Objective (RTO):

- Target: less than 30 minutes.
- Measured logical restore: 18m 42.385s.
- Remaining target budget: 11m 17.615s.

The measured restore duration is below the target,
but complete end-to-end production RTO has not
been demonstrated.

Detection, provisioning, validation, application
reconnection and service restoration must also
be included in a complete RTO measurement.

## 11. Limitations and Remaining Operational Work

- WSL and the host must remain available for cron.
- Missed cron executions are not automatically recovered.
- Full unattended nightly execution remains unobserved.
- Binary logs are retained locally but not archived offsite.
- External backup rotation is not automated.
- External backup encryption is not implemented.
- Windows filesystem access controls require separate review.
- Login-path credentials are obfuscated, not strongly encrypted.
- Production-scale physical recovery has not been tested.
- Full host-loss recovery has not been demonstrated.
- Monthly restore drills and quarterly PITR drills
  are recommended but are not automatically scheduled.

## 12. Conclusion

All eleven planned T07 implementation and laboratory
documentation tasks have been addressed.

Logical recovery, physical and incremental recovery,
point-in-time recovery, selective repair, automated
backup, retention testing and independent backup
verification were successfully demonstrated.

Operational disaster recovery guarantees remain
subject to the limitations documented above.
