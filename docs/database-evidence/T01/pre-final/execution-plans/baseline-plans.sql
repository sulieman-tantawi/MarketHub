
SELECT DATABASE() AS active_database;
SELECT VERSION() AS mysql_version;
SET SESSION max_execution_time=60000;
SET @customer=1500002;
SET @currency='ILS';
START TRANSACTION READ ONLY;

SET SESSION max_execution_time = 60000;

SELECT 'Q01 - Product management';

EXPLAIN ANALYZE
SELECT id, tenant_id, store_id, sku, title,
       category, price, stock_qty, is_active, created_at
FROM products
WHERE tenant_id=1 AND store_id=1
ORDER BY id DESC LIMIT 50;

SELECT 'Q02 - Inventory listing';

EXPLAIN ANALYZE
SELECT id, sku, title, category, price,
       stock_qty, is_active
FROM products
WHERE tenant_id=1 AND store_id=1
ORDER BY title ASC;

SELECT 'Q03 - Merchant order listing';

EXPLAIN ANALYZE
SELECT id, tenant_id, order_number, status,
       total, currency, item_count, created_at
FROM orders
WHERE tenant_id=1 AND store_id=1
ORDER BY created_at DESC, id DESC
LIMIT 50;

SELECT 'Q04 - Customer order history';

EXPLAIN ANALYZE
SELECT id, order_number, status, total,
       currency, item_count, created_at
FROM orders
WHERE tenant_id=1 AND store_id=1
AND customer_id=@customer
ORDER BY created_at DESC, id DESC
LIMIT 50;

SELECT 'Q05 - Payment-aware revenue';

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

SELECT 'Q06 - Order status distribution';

EXPLAIN ANALYZE
SELECT status, COUNT(*) AS total
FROM orders
WHERE tenant_id=1 AND store_id=1
AND created_at >= '2026-08-01'
AND created_at < '2026-09-01'
GROUP BY status
ORDER BY total DESC;

SELECT 'Q07 - Daily captured sales';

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

SELECT 'Q08 - Top selling products';

EXPLAIN ANALYZE
SELECT p.id, p.title, p.sku,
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

SELECT 'Q09 - Product browsing';

EXPLAIN ANALYZE
SELECT id, sku, title, category, price
FROM products
WHERE tenant_id=1 AND store_id=1
AND is_active=1 AND id>0
ORDER BY id LIMIT 50;

SELECT 'Q10 - Tenant event analytics';

EXPLAIN ANALYZE
SELECT event_type, COUNT(*) AS total
FROM events
WHERE tenant_id=1
AND occurred_at >= '2026-08-01'
AND occurred_at < '2026-09-01'
GROUP BY event_type;

ROLLBACK;
