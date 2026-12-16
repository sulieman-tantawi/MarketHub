SELECT DATABASE() AS active_database;
SET SESSION TRANSACTION ISOLATION LEVEL REPEATABLE READ;
SET SESSION max_execution_time=600000;
START TRANSACTION WITH CONSISTENT SNAPSHOT, READ ONLY;

SELECT COUNT(*) AS source_rows, MAX(id) AS source_max_id
FROM events;
SELECT COUNT(*) AS target_rows, MAX(id) AS target_max_id
FROM events_partitioned;
SELECT COUNT(*) AS pending_queue FROM events_sync_queue;


SELECT
    1 AS range_start,
    1000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 1 AND 1000000;


SELECT
    1 AS range_start,
    1000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 1 AND 1000000;


SELECT
    1000001 AS range_start,
    2000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 1000001 AND 2000000;


SELECT
    1000001 AS range_start,
    2000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 1000001 AND 2000000;


SELECT
    2000001 AS range_start,
    3000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 2000001 AND 3000000;


SELECT
    2000001 AS range_start,
    3000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 2000001 AND 3000000;


SELECT
    3000001 AS range_start,
    4000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 3000001 AND 4000000;


SELECT
    3000001 AS range_start,
    4000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 3000001 AND 4000000;


SELECT
    4000001 AS range_start,
    5000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 4000001 AND 5000000;


SELECT
    4000001 AS range_start,
    5000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 4000001 AND 5000000;


SELECT
    5000001 AS range_start,
    6000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 5000001 AND 6000000;


SELECT
    5000001 AS range_start,
    6000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 5000001 AND 6000000;


SELECT
    6000001 AS range_start,
    7000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 6000001 AND 7000000;


SELECT
    6000001 AS range_start,
    7000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 6000001 AND 7000000;


SELECT
    7000001 AS range_start,
    8000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 7000001 AND 8000000;


SELECT
    7000001 AS range_start,
    8000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 7000001 AND 8000000;


SELECT
    8000001 AS range_start,
    9000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 8000001 AND 9000000;


SELECT
    8000001 AS range_start,
    9000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 8000001 AND 9000000;


SELECT
    9000001 AS range_start,
    10000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 9000001 AND 10000000;


SELECT
    9000001 AS range_start,
    10000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 9000001 AND 10000000;


SELECT
    10000001 AS range_start,
    11000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 10000001 AND 11000000;


SELECT
    10000001 AS range_start,
    11000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 10000001 AND 11000000;


SELECT
    11000001 AS range_start,
    12000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 11000001 AND 12000000;


SELECT
    11000001 AS range_start,
    12000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 11000001 AND 12000000;


SELECT
    12000001 AS range_start,
    13000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 12000001 AND 13000000;


SELECT
    12000001 AS range_start,
    13000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 12000001 AND 13000000;


SELECT
    13000001 AS range_start,
    14000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 13000001 AND 14000000;


SELECT
    13000001 AS range_start,
    14000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 13000001 AND 14000000;


SELECT
    14000001 AS range_start,
    15000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 14000001 AND 15000000;


SELECT
    14000001 AS range_start,
    15000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 14000001 AND 15000000;


SELECT
    15000001 AS range_start,
    16000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 15000001 AND 16000000;


SELECT
    15000001 AS range_start,
    16000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 15000001 AND 16000000;


SELECT
    16000001 AS range_start,
    17000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 16000001 AND 17000000;


SELECT
    16000001 AS range_start,
    17000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 16000001 AND 17000000;


SELECT
    17000001 AS range_start,
    18000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 17000001 AND 18000000;


SELECT
    17000001 AS range_start,
    18000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 17000001 AND 18000000;


SELECT
    18000001 AS range_start,
    19000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 18000001 AND 19000000;


SELECT
    18000001 AS range_start,
    19000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 18000001 AND 19000000;


SELECT
    19000001 AS range_start,
    20000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 19000001 AND 20000000;


SELECT
    19000001 AS range_start,
    20000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 19000001 AND 20000000;


SELECT
    20000001 AS range_start,
    21000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 20000001 AND 21000000;


SELECT
    20000001 AS range_start,
    21000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 20000001 AND 21000000;


SELECT
    21000001 AS range_start,
    22000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 21000001 AND 22000000;


SELECT
    21000001 AS range_start,
    22000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 21000001 AND 22000000;


SELECT
    22000001 AS range_start,
    23000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 22000001 AND 23000000;


SELECT
    22000001 AS range_start,
    23000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 22000001 AND 23000000;


SELECT
    23000001 AS range_start,
    24000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 23000001 AND 24000000;


SELECT
    23000001 AS range_start,
    24000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 23000001 AND 24000000;


SELECT
    24000001 AS range_start,
    25000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 24000001 AND 25000000;


SELECT
    24000001 AS range_start,
    25000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 24000001 AND 25000000;


SELECT
    25000001 AS range_start,
    26000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 25000001 AND 26000000;


SELECT
    25000001 AS range_start,
    26000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 25000001 AND 26000000;


SELECT
    26000001 AS range_start,
    27000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 26000001 AND 27000000;


SELECT
    26000001 AS range_start,
    27000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 26000001 AND 27000000;


SELECT
    27000001 AS range_start,
    28000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 27000001 AND 28000000;


SELECT
    27000001 AS range_start,
    28000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 27000001 AND 28000000;


SELECT
    28000001 AS range_start,
    29000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 28000001 AND 29000000;


SELECT
    28000001 AS range_start,
    29000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 28000001 AND 29000000;


SELECT
    29000001 AS range_start,
    30000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 29000001 AND 30000000;


SELECT
    29000001 AS range_start,
    30000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 29000001 AND 30000000;


SELECT
    30000001 AS range_start,
    31000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 30000001 AND 31000000;


SELECT
    30000001 AS range_start,
    31000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 30000001 AND 31000000;


SELECT
    31000001 AS range_start,
    32000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 31000001 AND 32000000;


SELECT
    31000001 AS range_start,
    32000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 31000001 AND 32000000;


SELECT
    32000001 AS range_start,
    33000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 32000001 AND 33000000;


SELECT
    32000001 AS range_start,
    33000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 32000001 AND 33000000;


SELECT
    33000001 AS range_start,
    34000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 33000001 AND 34000000;


SELECT
    33000001 AS range_start,
    34000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 33000001 AND 34000000;


SELECT
    34000001 AS range_start,
    35000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 34000001 AND 35000000;


SELECT
    34000001 AS range_start,
    35000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 34000001 AND 35000000;


SELECT
    35000001 AS range_start,
    36000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 35000001 AND 36000000;


SELECT
    35000001 AS range_start,
    36000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 35000001 AND 36000000;


SELECT
    36000001 AS range_start,
    37000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 36000001 AND 37000000;


SELECT
    36000001 AS range_start,
    37000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 36000001 AND 37000000;


SELECT
    37000001 AS range_start,
    38000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 37000001 AND 38000000;


SELECT
    37000001 AS range_start,
    38000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 37000001 AND 38000000;


SELECT
    38000001 AS range_start,
    39000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 38000001 AND 39000000;


SELECT
    38000001 AS range_start,
    39000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 38000001 AND 39000000;


SELECT
    39000001 AS range_start,
    40000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 39000001 AND 40000000;


SELECT
    39000001 AS range_start,
    40000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 39000001 AND 40000000;


SELECT
    40000001 AS range_start,
    41000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 40000001 AND 41000000;


SELECT
    40000001 AS range_start,
    41000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 40000001 AND 41000000;


SELECT
    41000001 AS range_start,
    42000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 41000001 AND 42000000;


SELECT
    41000001 AS range_start,
    42000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 41000001 AND 42000000;


SELECT
    42000001 AS range_start,
    43000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 42000001 AND 43000000;


SELECT
    42000001 AS range_start,
    43000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 42000001 AND 43000000;


SELECT
    43000001 AS range_start,
    44000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 43000001 AND 44000000;


SELECT
    43000001 AS range_start,
    44000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 43000001 AND 44000000;


SELECT
    44000001 AS range_start,
    45000000 AS range_end,
    COUNT(*) AS source_join_rows,
    COALESCE(SUM(p.id IS NULL),0) AS missing_rows,
    COALESCE(SUM(
        p.id IS NOT NULL AND NOT ((s.`tenant_id` <=> p.`tenant_id`)
 AND (s.`store_id` <=> p.`store_id`)
 AND (s.`customer_id` <=> p.`customer_id`)
 AND (s.`session_id` <=> p.`session_id`)
 AND (s.`event_type` <=> p.`event_type`)
 AND (s.`product_id` <=> p.`product_id`)
 AND (s.`order_id` <=> p.`order_id`)
 AND (s.`device` <=> p.`device`)
 AND (s.`country_code` <=> p.`country_code`)
 AND (s.`properties` <=> p.`properties`)
 AND (s.`occurred_at` <=> p.`occurred_at`))
    ),0) AS mismatched_rows
FROM events s
LEFT JOIN events_partitioned p
    ON p.id=s.id
    AND p.occurred_at=s.occurred_at
WHERE s.id BETWEEN 44000001 AND 45000000;


SELECT
    44000001 AS range_start,
    45000000 AS range_end,
    COUNT(*) AS target_rows,
    COALESCE(SUM(s.id IS NULL),0) AS orphan_rows
FROM events_partitioned p
LEFT JOIN events s
    ON s.id=p.id
    AND s.occurred_at=p.occurred_at
WHERE p.id BETWEEN 44000001 AND 45000000;


SELECT COUNT(*) AS source_outside_range
FROM events WHERE id > 45000000;

SELECT COUNT(*) AS target_outside_range
FROM events_partitioned WHERE id > 45000000;

ROLLBACK;
