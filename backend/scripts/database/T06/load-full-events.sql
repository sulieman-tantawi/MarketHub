-- Run once against an empty partitioned test table.
USE markethub_test_restore;
SET SESSION sql_log_bin = 0;

INSERT INTO events_partitioned
SELECT * FROM events;

SELECT ROW_COUNT() AS copied_rows;
ANALYZE TABLE events_partitioned;
