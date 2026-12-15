USE markethub_test_restore;

EXPLAIN
SELECT event_type, COUNT(*) AS total
FROM events_partitioned
WHERE tenant_id = 1
AND occurred_at >= '2026-08-01'
AND occurred_at < '2026-09-01'
GROUP BY event_type;

EXPLAIN
SELECT event_type, COUNT(*) AS total
FROM events_partitioned
WHERE tenant_id = 1
AND occurred_at >= '2025-12-01'
AND occurred_at < '2026-02-01'
GROUP BY event_type;

EXPLAIN ANALYZE
SELECT event_type, COUNT(*) AS total
FROM events_partitioned
WHERE tenant_id = 1
AND occurred_at >= '2026-08-01'
AND occurred_at < '2026-09-01'
GROUP BY event_type;
