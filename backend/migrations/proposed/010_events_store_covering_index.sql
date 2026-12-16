-- PROPOSAL ONLY: requires DBA and team approval.
-- Tested on markethub_test_restore.
-- Requires the partitioned events table.
-- Additional index storage: approximately 1433 MiB.
-- Schedule deployment during a suitable maintenance window.

ALTER TABLE events_partitioned
ADD INDEX idx_events_tenant_store_date_type
(tenant_id, store_id, occurred_at, event_type),
ALGORITHM=INPLACE, LOCK=NONE;
