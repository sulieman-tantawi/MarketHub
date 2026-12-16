# Migration 013 - Full Dataset Validation

## Environment

- Integration commit: 85cdc0c
- MySQL: 8.0.46
- Database: markethub_test_restore
- Customers: 1,500,002
- Stores: 200
- Tenants: 180
- Shared database unchanged.
- Foreign key checks enabled.
- Session binary logging disabled for migration and test DML.

## Migration result

Migration 013 completed successfully.
Recorded wall-clock time: 28.703 seconds.
This includes interactive password entry.

Preflight and postflight:
- Invalid customers: 0
- Invalid links: 0
- Duplicate account/store pairs: 0
- Duplicate store/customer pairs: 0
- Customer count unchanged.

Added two composite foreign keys and three indexes.

## Storage

Customers table:
- Before data: 162.719 MiB
- After data: 170.719 MiB
- Before indexes: 110.000 MiB
- After indexes: 174.141 MiB
- Estimated index growth: 64.141 MiB (58.31%)

The baseline used cached statistics, while the final
measurement bypassed the information_schema cache.
The storage comparison is therefore approximate.

## Integrity tests

| Test | Result |
|---|---|
| Valid scoped relationship | PASS |
| Cross-store link | PASS (1452) |
| Cross-tenant customer insert | PASS (1452) |
| Cross-tenant customer update | PASS (1452) |
| Linked customer scope mutation | PASS (1451) |
| Rollback cleanup | PASS |

Total: 6/6 passed.

The initial test attempt stopped because only one
store was enabled. The corrected test temporarily
enabled store 2 inside the test transaction.

After rollback:
- Customers: 1,500,002
- Remaining test accounts: 0
- Remaining test customers: 0
- Remaining test procedures: 0
- Original store access restored.

AUTO_INCREMENT values may advance despite rollback.

## Remaining application validation

The full dataset uses VARCHAR(60) for first_name
and last_name, and VARCHAR(190) for customer email.
The reviewed provisioning implementation permits
80-character name components, while account email
supports 254 characters.

Application validation must match the actual schema.
Full-scale HTTP provisioning and concurrency tests
remain pending.

Migration success does not imply application rollout
approval. Production migration and provisioning
activation remain pending team integration.
