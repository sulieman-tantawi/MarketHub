# MarketHub Migration Policy

## Version control

- Every schema change requires a versioned SQL file.
- Review migrations before approval.
- Never edit an applied migration.
- Use a new migration for corrections.
- Record SHA-256 checksum, version, operator and duration.
- Reject checksum mismatches.
- Prevent concurrent migration execution.

## Current migration candidates

| Version | Purpose | Status |
|---|---|---|
| 001-002 | Inventory and synchronization | Previously applied |
| 003 | Checkout idempotency | Tested on restored database |
| 004 | Order and payment changes | Tested on restored database |
| 005 | Merchant order index | Tested on restored database |
| 006 | Identity and store authorization | Pending approval |
| 007 | Analytics permission | Pending approval |

Migration 007 depends on 006.

Verify actual schema state before deployment.
Do not mark historical migrations as applied without evidence.

## MySQL deployment

- Use a dedicated migration account.
- Verify server identity and target database.
- Verify backup integrity and recovery coordinates.
- Test on a production-sized restored database.
- Inspect foreign-key compatibility and existing data.
- Inspect open transactions and metadata locks.
- Set a short session lock_wait_timeout.
- Review supported ALTER algorithm and locking behavior.
- Record successful migrations only after verification.

MySQL DDL can implicitly commit.
Do not assume multi-statement DDL is atomic.
Inspect partial changes before retrying failed migrations.

## Verification scope

The SQLite test demonstrates migration tracking logic.
It does not implement or validate a production MySQL
migration runner or MySQL DDL rollback behavior.
