USE markethub_test_restore;

SET SESSION sql_log_bin = 0;

CREATE TABLE events_partitioned LIKE events;

ALTER TABLE events_partitioned
DROP PRIMARY KEY,
ADD PRIMARY KEY (id, occurred_at)
PARTITION BY RANGE COLUMNS (occurred_at) (
    PARTITION p2024 VALUES LESS THAN ('2025-01-01'),
    PARTITION p2025 VALUES LESS THAN ('2026-01-01'),
    PARTITION p2026 VALUES LESS THAN ('2027-01-01'),
    PARTITION p_future VALUES LESS THAN (MAXVALUE)
);

SHOW CREATE TABLE events_partitioned;
