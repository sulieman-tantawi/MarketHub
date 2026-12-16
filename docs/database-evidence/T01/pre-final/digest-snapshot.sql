-- Run before warm-up and again around the measured workload on its own schema.
SELECT DIGEST AS digest, DIGEST_TEXT AS statement_shape, COUNT_STAR AS executions,
       SUM_TIMER_WAIT AS picoseconds, SUM_ROWS_EXAMINED AS examined,
       SUM_ROWS_SENT AS sent, SUM_CREATED_TMP_TABLES AS temporary_tables,
       SUM_CREATED_TMP_DISK_TABLES AS disk_tables, SUM_SORT_ROWS AS sorted_rows
FROM performance_schema.events_statements_summary_by_digest
WHERE SCHEMA_NAME = DATABASE() AND DIGEST IS NOT NULL
  AND DIGEST_TEXT REGEXP '^(SELECT|WITH|INSERT|UPDATE|DELETE) '
  AND DIGEST_TEXT NOT REGEXP 'performance_schema|information_schema|hardening_lab_marker|version_comment';
