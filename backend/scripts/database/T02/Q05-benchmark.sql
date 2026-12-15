
SET SESSION max_execution_time=60000;
SET @currency=(SELECT currency FROM stores WHERE id=1);


EXPLAIN ANALYZE
SELECT COUNT(*) AS totalOrders,
       COALESCE(SUM(
           CASE WHEN p.status='captured'
           AND p.currency=o.currency
           AND o.currency=@currency
           AND o.status NOT IN ('cancelled','refunded')
           THEN p.amount ELSE 0 END
       ),0) AS totalRevenue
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
AND o.created_at < '2026-09-01';
