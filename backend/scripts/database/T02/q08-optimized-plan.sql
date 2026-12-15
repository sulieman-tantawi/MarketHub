
SET SESSION max_execution_time=120000;
SET @currency=(SELECT currency FROM stores WHERE id=1);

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
