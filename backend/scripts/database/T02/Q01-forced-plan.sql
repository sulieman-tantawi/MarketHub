
SET SESSION max_execution_time=60000;
SET @currency=(SELECT currency FROM stores WHERE id=1);


EXPLAIN ANALYZE
SELECT id, tenant_id, store_id, sku, title,
       category, price, stock_qty, is_active, created_at
FROM products FORCE INDEX (idx_products_tenant_store_id)
WHERE tenant_id=1 AND store_id=1
ORDER BY id DESC LIMIT 50;
