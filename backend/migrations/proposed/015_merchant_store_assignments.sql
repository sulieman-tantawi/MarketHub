-- Proposed Store Access lifecycle table.
-- Do NOT apply to the shared database without team approval.

CREATE TABLE mh_merchant_store_assignments (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,

    merchant_account_id BIGINT UNSIGNED NOT NULL,
    store_id INT UNSIGNED NOT NULL,

    status ENUM('active', 'revoked') NOT NULL DEFAULT 'active',

    granted_by BIGINT UNSIGNED NOT NULL,
    granted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    revoked_by BIGINT UNSIGNED NULL,
    revoked_at DATETIME NULL,

    active_store_id INT UNSIGNED
        GENERATED ALWAYS AS (
            CASE
                WHEN status = 'active' THEN store_id
                ELSE NULL
            END
        ) STORED,

    PRIMARY KEY (id),

    UNIQUE KEY uq_merchant_active_store (
        merchant_account_id,
        active_store_id
    ),

    KEY idx_store_assignment_status (
        store_id,
        status
    ),

    KEY idx_merchant_assignment_history (
        merchant_account_id,
        granted_at
    ),

    CONSTRAINT fk_assignment_merchant
        FOREIGN KEY (merchant_account_id)
        REFERENCES mh_accounts(id),

    CONSTRAINT fk_assignment_store
        FOREIGN KEY (store_id)
        REFERENCES stores(id),

    CONSTRAINT fk_assignment_granted_by
        FOREIGN KEY (granted_by)
        REFERENCES mh_accounts(id),

    CONSTRAINT fk_assignment_revoked_by
        FOREIGN KEY (revoked_by)
        REFERENCES mh_accounts(id),

    CONSTRAINT chk_assignment_revocation
        CHECK (
            (
                status = 'active'
                AND revoked_by IS NULL
                AND revoked_at IS NULL
            )
            OR
            (
                status = 'revoked'
                AND revoked_by IS NOT NULL
                AND revoked_at IS NOT NULL
            )
        )
) ENGINE=InnoDB;
