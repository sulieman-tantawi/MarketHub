# MarketHub Database Operations — T09

## Implemented functionality

- MySQL performance_schema metrics collection.
- Background sampling with freshness detection.
- Counter rates and interval histogram p95.
- One-hour in-memory metrics history.
- Database health dashboard.
- CPU, disk, connections and replication metrics.
- Seven alert rules with duration and recovery tracking.
- Seven operational runbooks.
- Persistent JSONL alert journal.
- Dedicated monitoring account.
- Protected local monitoring endpoint.

## Monitoring configuration

See backend/.env.example for environment variables.

Use a dedicated monitoring database account.
Keep credentials outside version control.

Enable MONITOR_DB_ENABLED and configure MONITOR_DB_*
variables. Configure MONITOR_ACCESS_USER and
MONITOR_ACCESS_PASSWORD.

Optional infrastructure and replica monitoring
variables are documented in backend/.env.example.

Set MONITOR_ALERT_LOG_DIR to an absolute writable
directory to enable persistent alert events.

Use the frontend VITE_API_BASE_URL setting to point
to the monitoring backend.

The monitoring endpoint is:

GET /api/monitoring/dashboard

## Verified evidence

- 38 automated monitoring tests.
- Seven simulated alert scenarios.
- Seven firing and seven resolved simulation events.
- Real collector connection failure detected.
- Protected API exposed the real firing alert.
- Real alert event persisted to disk.
- Original monitoring backend remained healthy.
- Twelve isolated MySQL privilege checks.
- Seven SQLite migration tracking checks.
- Ten isolated MySQL schema evolution checks.
- Scheduled backup completed in 142 seconds.
- Backup SHA-256 and gzip integrity checks passed.

## Reproduce automated checks

From backend:

    node --test tests/monitoring/*.test.js
    node scripts/monitoring/verify-alerts.js
    python3 scripts/operations/verify-migration-tracking.py

From frontend:

    npm ci
    npm run build

## Operations documentation

- ALERT-RUNBOOKS.md
- MIGRATION-POLICY.md
- schema-migrations.sql
- RELEASE-ROLLBACK-PLAN.md
- EXPAND-MIGRATE-CONTRACT.md

## Limitations and pending integration

- Metrics history and UI event history reset on restart.
- Persistent journal cleanup runs when new events occur.
- No external notification or backend outage monitor.
- Metrics include monitoring traffic.
- CPU and disk describe the WSL environment.
- PROCESS privilege exposes session metadata.
- Local Basic authentication is not production RBAC.
- TLS enforcement and shared-account changes require
  coordination with the team.
- Two moderate development dependency advisories remain.
- Migration tracking is a SQLite logic demonstration,
  not a production MySQL migration runner.
- Release and rollback plan is proposed, not executed.
- Schema evolution was tested on an isolated MySQL lab.
- Shared migrations and final integration remain pending.

The checkout-specific traffic alert requires a verified
application traffic baseline and is not implemented.

No production release or shared schema deployment is
claimed by this documentation.
