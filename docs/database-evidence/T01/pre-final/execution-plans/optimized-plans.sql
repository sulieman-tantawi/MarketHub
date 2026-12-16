
SELECT DATABASE() AS active_database;
SELECT VERSION() AS mysql_version;
SET SESSION max_execution_time=60000;
SET @customer=1500002;
SET @currency='ILS';
START TRANSACTION READ ONLY;

SELECT 'Q01 - Forced composite index';

EXPLAIN ANALYZE
SELECT id, tenant_id, store_id, sku, title,
       category, price, stock_qty, is_active, created_at
FROM products FORCE INDEX (idx_products_tenant_store_id)
WHERE tenant_id=1 AND store_id=1
ORDER BY id DESC LIMIT 50;

SELECT 'Q08 - STRAIGHT_JOIN comparison';


EXPLAIN ANALYZE
SELECT STRAIGHT_JOIN p.id, p.title, p.sku,
       SUM(oi.quantity) AS unitsSold,
       SUM(oi.line_total) AS grossItemSales
FROM orders o
LEFT JOIN payments pay ON pay.id=COALESCE(
    (SELECT id FROM payments
     WHERE checkout_order_id=o.id
     AND tenant_id=o.tenant_id),
    (SELECT MAX(id) FROM payments
     WHERE order_id=o.id
     AND tenant_id=o.tenant_id)
)
JOIN order_items oi ON oi.order_id=o.id
JOIN products p ON p.id=oi.product_id
WHERE o.tenant_id=1 AND o.store_id=1
AND oi.tenant_id=o.tenant_id
AND p.tenant_id=o.tenant_id
AND p.store_id=o.store_id
AND o.created_at >= '2026-08-01'
AND o.created_at < '2026-09-01'
AND pay.status='captured'
AND pay.currency=o.currency
AND o.currency=@currency
AND o.status NOT IN ('cancelled','refunded')
GROUP BY p.id,p.title,p.sku
ORDER BY unitsSold DESC,grossItemSales DESC
LIMIT 10;



SELECT 'Q10 - Partitioned store event analytics';

EXPLAIN ANALYZE
SELECT event_type AS eventType, COUNT(*) AS total
FROM events_partitioned
WHERE tenant_id=1 AND store_id=1
AND occurred_at >= '2026-08-01'
AND occurred_at < '2026-09-01'
GROUP BY event_type
ORDER BY event_type;

SELECT 'Q10 - Partition pruning';

EXPLAIN
SELECT event_type AS eventType, COUNT(*) AS total
FROM events_partitioned
WHERE tenant_id=1 AND store_id=1
AND occurred_at >= '2026-08-01'
AND occurred_at < '2026-09-01'
GROUP BY event_type
ORDER BY event_type;

ROLLBACK;
