USE markethub_test_restore;
SET SESSION sql_log_bin = 0;

ALTER TABLE events_partitioned
ADD INDEX idx_events_tenant_date_type
(tenant_id, occurred_at, event_type);

ANALYZE TABLE events_partitioned;
