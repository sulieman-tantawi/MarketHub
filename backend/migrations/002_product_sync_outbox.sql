CREATE TABLE IF NOT EXISTS product_sync_outbox (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    product_id BIGINT UNSIGNED NOT NULL,

    operation ENUM(
        'INSERT',
        'UPDATE',
        'DELETE'
    ) NOT NULL,

    status ENUM(
        'pending',
        'processed'
    ) NOT NULL DEFAULT 'pending',

    attempts INT UNSIGNED NOT NULL DEFAULT 0,
    last_error TEXT NULL,

    created_at DATETIME(6)
        NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    next_attempt_at DATETIME(6)
        NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    processed_at DATETIME(6) NULL,

    INDEX idx_sync_pending (
        status, next_attempt_at, id
    ),

    INDEX idx_sync_product (product_id, id)
) ENGINE=InnoDB;

CREATE TRIGGER trg_product_sync_insert
AFTER INSERT ON products
FOR EACH ROW
INSERT INTO product_sync_outbox
    (product_id, operation)
VALUES
    (NEW.id, 'INSERT');

CREATE TRIGGER trg_product_sync_update
AFTER UPDATE ON products
FOR EACH ROW
INSERT INTO product_sync_outbox
    (product_id, operation)
VALUES
    (NEW.id, 'UPDATE');

CREATE TRIGGER trg_product_sync_delete
AFTER DELETE ON products
FOR EACH ROW
INSERT INTO product_sync_outbox
    (product_id, operation)
VALUES
    (OLD.id, 'DELETE');
