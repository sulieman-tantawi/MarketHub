# MarketHub — Database Recovery Runbook

## 1. Incident Response

1. Identify the affected database and server.
2. Record the incident time and transaction details.
3. Coordinate with the team to stop affected writes.
4. Preserve available backups and binary logs.
5. Do not purge binary logs or overwrite the source.
6. Identify the required recovery point.
7. Select the appropriate recovery strategy.

## 2. Backup Locations

Manual backups:

    ~/markethub-backups/

Automated backups:

    ~/markethub-backups/automated/

Execution logs:

    ~/markethub-ops/logs/

External backup:

    E:\Sulieman\MarketHub_Backups\

Evidence:

    ~/markethub-evidence/07-backup-recovery/

## 3. Verify Backup Integrity

From the selected automated backup directory:

    sha256sum -c SHA256SUMS
    gzip -t shopdb_full.sql.gz
    cat metadata.txt
    cat binlog-position.txt

Do not restore a backup that fails verification.

## 4. Full Logical Recovery

1. Select the newest valid backup preceding the incident.
2. Prepare an isolated compatible MySQL instance.
3. Verify the recovery server identity.
4. Disable external application access and event execution.
5. Review the dump for schema-qualified objects,
   DEFINER clauses and database selection statements.
6. Create an empty recovery schema.
7. Restore the dump into that schema.
8. Verify table counts, constraints, triggers and
   relevant business metrics.
9. Obtain approval before any production cutover.

Illustrative restore command for an isolated server:

    set -o pipefail
    gzip -dc shopdb_full.sql.gz |
        mysql --protocol=TCP \
        -h 127.0.0.1 -P 3309 \
        -u recovery_admin -p recovery_db

Port 3309 and recovery_admin are illustrative.
Provision and verify the isolated instance first.
Never substitute the live primary without an approved plan.

## 5. Point-in-Time Recovery

1. Identify the backup binary log coordinates.
2. Collect every required binary log.
3. Decode and inspect transaction boundaries.
4. Identify the destructive transaction.
5. Restore the base backup into an isolated instance.
6. Replay valid events up to the bad transaction boundary.
7. Verify the reconstructed database.

Inspection example:

    mysqlbinlog --base64-output=DECODE-ROWS \
        -vv binary-log-file

For replay, generate executable mysqlbinlog output
without DECODE-ROWS and verify the database mapping,
GTID handling and start/stop positions.

For multiple log files, preserve their chronological
order and use the correct first and final boundaries.

## 6. Selective Data Recovery

1. Identify missing or corrupted records.
2. Compare reconstructed data with current data.
3. Preserve valid transactions committed after the incident.
4. Review dependencies and foreign keys.
5. Prepare a scoped transactional repair.
6. Obtain approval before modifying production.
7. Verify repaired records and unaffected transactions.

## 7. Physical and Incremental Recovery

1. Confirm MySQL and XtraBackup compatibility.
2. Preserve original full and incremental backups.
3. Create working copies.
4. Validate checkpoint continuity.
5. Prepare the full backup using apply-log-only.
6. Apply incremental backups in order.
7. Complete final preparation.
8. Restore into an empty isolated data directory.
9. Set correct ownership and unique server identity.
10. Start the isolated MySQL instance.
11. Verify checksums and business metrics.

Never copy physical backup files over a running
production MySQL data directory.

## 8. Routine Backup Operations

Manual execution of the automated script:

    ~/markethub-ops/backup-shopdb.sh

Check scheduling:

    crontab -l
    systemctl is-active cron

Inspect recent logs:

    ls -lt ~/markethub-ops/logs/

Check available storage:

    df -h

Confirm a new verified backup exists after each
scheduled execution.

## 9. Recommended Maintenance

Daily:
- Check backup success and available storage.

Weekly:
- Rotate and verify independent backup copies.
- Review retention and binary log availability.

Monthly:
- Perform an isolated restore drill.

Quarterly:
- Perform a PITR and selective recovery drill.
- Measure end-to-end RTO and achieved RPO.

Independent copies should be encrypted and stored
separately from the primary host.

## 10. Recovery Acceptance Criteria

- Backup integrity checks pass.
- Correct recovery point is verified.
- Expected table counts match.
- Relevant checksums match.
- Business totals and constraints are correct.
- Valid later transactions are preserved where required.
- Application connectivity and functionality are verified.
- Recovery duration and data-loss window are recorded.
- Team approval is obtained before reopening writes.
