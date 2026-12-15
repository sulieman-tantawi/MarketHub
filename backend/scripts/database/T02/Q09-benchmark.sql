
SET SESSION max_execution_time=60000;
SET @currency=(SELECT currency FROM stores WHERE id=1);


EXPLAIN ANALYZE
SELECT id, sku, title, category, price
FROM products
WHERE tenant_id=1 AND store_id=1
AND is_active=1 AND id>0
ORDER BY id LIMIT 50;
