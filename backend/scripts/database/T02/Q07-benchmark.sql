
SET SESSION max_execution_time=60000;
SET @currency=(SELECT currency FROM stores WHERE id=1);


EXPLAIN ANALYZE
SELECT DATE_FORMAT(o.created_at,'%Y-%m-%d') AS day,
       COUNT(*) AS orders,
       SUM(p.amount) AS revenue
FROM orders o
LEFT JOIN payments p ON p.id=COALESCE(
    (SELECT id FROM payments
     WHERE checkout_order_id=o.id
     AND tenant_id=o.tenant_id),
    (SELECT MAX(id) FROM payments
     WHERE order_id=o.id
     AND tenant_id=o.tenant_id)
)
WHERE o.tenant_id=1 AND o.store_id=1
AND o.created_at >= '2026-08-01'
AND o.created_at < '2026-09-01'
AND p.status='captured'
AND p.currency=o.currency
AND o.currency=@currency
AND o.status NOT IN ('cancelled','refunded')
GROUP BY day ORDER BY day;
