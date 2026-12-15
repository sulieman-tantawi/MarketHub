USE markethub_test_restore;

SELECT 'BASELINE' AS test;

EXPLAIN ANALYZE
SELECT event_type, COUNT(*) AS total
FROM events
WHERE tenant_id = 1
AND occurred_at >= '2026-08-01'
AND occurred_at < '2026-09-01'
GROUP BY event_type;

SELECT 'PARTITIONED' AS test;

EXPLAIN ANALYZE
SELECT event_type, COUNT(*) AS total
FROM events_partitioned
WHERE tenant_id = 1
AND occurred_at >= '2026-08-01'
AND occurred_at < '2026-09-01'
GROUP BY event_type;

SELECT event_type,
SUM(original_count) AS original_count,
SUM(partitioned_count) AS partitioned_count
FROM (
    SELECT event_type, COUNT(*) AS original_count,
           0 AS partitioned_count
    FROM events
    WHERE tenant_id = 1
    AND occurred_at >= '2026-08-01'
    AND occurred_at < '2026-09-01'
    GROUP BY event_type
    UNION ALL
    SELECT event_type, 0, COUNT(*)
    FROM events_partitioned
    WHERE tenant_id = 1
    AND occurred_at >= '2026-08-01'
    AND occurred_at < '2026-09-01'
    GROUP BY event_type
) AS comparison
GROUP BY event_type;
