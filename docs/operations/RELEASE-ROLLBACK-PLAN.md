# MarketHub Release and Rollback Plan

Status: Proposed; requires team approval.

## Pre-release gates

- Confirm final branch and commit for every team member.
- Resolve integration conflicts in a dedicated branch.
- Approve migration ordering and dependencies.
- Verify full backup, checksum and binlog coordinates.
- Test migrations on the restored full-size database.
- Record baseline response times and database metrics.
- Pass automated tests and browser smoke tests.

## Deployment order

1. Prepare verified backup and recovery coordinates.
2. Apply approved backward-compatible schema expansions.
3. Deploy integrated backend.
4. Deploy integrated frontend.
5. Run shopper and merchant smoke tests.
6. Verify tenant isolation and authorization.
7. Observe monitoring dashboard and alert status.

## Acceptance criteria

- Store pages and checkout below 1 second.
- Search and dashboards below 2 seconds.
- No cross-tenant data exposure.
- No stock or payment integrity violations.
- No unexplained critical alerts.

## Proposed rollback triggers

- Any confirmed tenant isolation violation.
- Any confirmed stock or payment integrity violation.
- Application error rate above 1% for five minutes.
- Database query p95 above 50 ms for five minutes,
  evaluated with sufficient comparable traffic.

Application error-rate instrumentation must be verified
before relying on that trigger.

## Recovery order

1. Stop the affected release or disable affected writes.
2. Preserve logs and identify the failing component.
3. Roll back application to the previous compatible commit.
4. Keep compatible additive schema changes.
5. Prefer a reviewed forward fix for schema problems.
6. Restore or perform PITR only when necessary.

Do not blindly reverse migrations or restore over
newer valid transactions.

## Responsibilities

- Sulieman: release coordination and database operations.
- Each contributor: validate their own features.
- Entire team: approve shared database changes.

Record release time, commit IDs, migration versions,
verification results and final approval.
