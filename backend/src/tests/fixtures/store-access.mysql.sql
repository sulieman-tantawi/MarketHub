-- Isolated Store Access integration-test schema.
-- Mirrors the relevant identity/store-grant structure:
-- migrations 006 + 007 + 010.
-- TEST DATABASE ONLY. Never apply to a shared or production database.

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS mh_store_grants;
DROP TABLE IF EXISTS mh_store_access;
DROP TABLE IF EXISTS mh_accounts;
DROP TABLE IF EXISTS stores;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE stores (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(150) NOT NULL,
  slug VARCHAR(180) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_stores_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE mh_accounts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL DEFAULT 'test-only-hash',
  role ENUM('customer', 'merchant', 'admin') NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (id),
  UNIQUE KEY uq_mh_accounts_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE mh_store_access (
  store_id INT UNSIGNED NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (store_id),
  CONSTRAINT fk_test_store_access_store
    FOREIGN KEY (store_id) REFERENCES stores(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE mh_store_grants (
  account_id BIGINT UNSIGNED NOT NULL,
  store_id INT UNSIGNED NOT NULL,
  permission ENUM(
    'orders:read',
    'orders:fulfill',
    'analytics:read',
    'products:read',
    'products:write'
  ) NOT NULL,
  PRIMARY KEY (account_id, store_id, permission),
  CONSTRAINT fk_test_store_grants_account
    FOREIGN KEY (account_id) REFERENCES mh_accounts(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_test_store_grants_store_access
    FOREIGN KEY (store_id) REFERENCES mh_store_access(store_id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
