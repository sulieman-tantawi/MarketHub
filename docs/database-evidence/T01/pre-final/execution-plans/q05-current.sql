SELECT DATABASE() AS active_database;

SET SESSION max_execution_time=60000;

START TRANSACTION READ ONLY;

EXPLAIN ANALYZE
SELECT
    COUNT(*) AS totalOrders,
    COALESCE(SUM(CASE
        WHEN p.status='captured'
        AND p.currency=o.currency
        AND o.currency='ILS'
        AND o.status NOT IN ('cancelled','refunded')
        THEN p.amount ELSE 0 END),0) AS totalRevenue,
    COUNT(CASE
        WHEN p.status='captured'
        AND p.currency=o.currency
        AND o.currency='ILS'
        AND o.status NOT IN ('cancelled','refunded')
        THEN 1 END) AS revenueOrders,
    COALESCE(AVG(CASE
        WHEN p.status='captured'
        AND p.currency=o.currency
        AND o.currency='ILS'
        AND o.status NOT IN ('cancelled','refunded')
        THEN p.amount END),0) AS averageOrderValue
FROM orders o
LEFT JOIN payments p ON p.id=COALESCE(
    (SELECT id FROM payments
     WHERE checkout_order_id=o.id
     AND tenant_id=o.tenant_id),
    (SELECT MAX(id) FROM payments
     WHERE order_id=o.id
     AND tenant_id=o.tenant_id)
)
AND p.tenant_id=o.tenant_id
AND p.order_id=o.id
WHERE o.tenant_id=1 AND o.store_id=1
AND o.created_at >= '2026-08-01'
AND o.created_at < '2026-09-01';

ROLLBACK;
