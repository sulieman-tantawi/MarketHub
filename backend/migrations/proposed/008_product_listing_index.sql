ALTER TABLE products
ADD INDEX idx_products_tenant_store_id
(tenant_id, store_id, id);
