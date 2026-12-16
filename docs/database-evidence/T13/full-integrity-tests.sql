SET SESSION information_schema_stats_expiry=0;

SELECT DATABASE(), @@foreign_key_checks, @@sql_log_bin;

SELECT TABLE_NAME,
ROUND(DATA_LENGTH/1048576,3) AS data_MiB,
ROUND(INDEX_LENGTH/1048576,3) AS index_MiB,
ROUND((DATA_LENGTH+INDEX_LENGTH)/1048576,3) AS total_MiB
FROM information_schema.tables
WHERE TABLE_SCHEMA=DATABASE()
AND TABLE_NAME IN ('customers','stores','mh_customer_links');

DELIMITER //

DROP PROCEDURE IF EXISTS mh_013_full_integrity_test//

CREATE PROCEDURE mh_013_full_integrity_test()
BEGIN
    DECLARE v_account BIGINT UNSIGNED;
    DECLARE v_customer BIGINT UNSIGNED;
    DECLARE v_store INT UNSIGNED;
    DECLARE v_other_store INT UNSIGNED;
    DECLARE v_tenant INT UNSIGNED;
    DECLARE v_other_tenant INT UNSIGNED;
    DECLARE v_errno INT DEFAULT 0;
    DECLARE v_email VARCHAR(190);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    INSERT INTO mh_store_access (store_id,is_active)
    VALUES (2,1)
    ON DUPLICATE KEY UPDATE is_active=1;

    SELECT s.id,s.tenant_id
    INTO v_store,v_tenant
    FROM stores s
    JOIN mh_store_access a ON a.store_id=s.id
    WHERE a.is_active=1
    ORDER BY s.id LIMIT 1;

    SELECT s.id INTO v_other_store
    FROM stores s
    JOIN mh_store_access a ON a.store_id=s.id
    WHERE s.id<>v_store AND a.is_active=1
    ORDER BY s.id LIMIT 1;

    SELECT id INTO v_other_tenant
    FROM tenants
    WHERE id<>v_tenant
    ORDER BY id LIMIT 1;

    IF v_store IS NULL OR v_other_store IS NULL
       OR v_other_tenant IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT='Missing test prerequisites';
    END IF;

    SET v_email=CONCAT('t13-',UUID(),'@example.invalid');

    INSERT INTO mh_accounts
        (email,full_name,password_hash,role)
    VALUES
        (v_email,'T13 Test','not-a-login','customer');

    SET v_account=LAST_INSERT_ID();

    INSERT INTO customers
        (tenant_id,store_id,email,first_name,
         last_name,country_code,created_at)
    VALUES
        (v_tenant,v_store,v_email,'T13','Test','PS',NOW());

    SET v_customer=LAST_INSERT_ID();

    INSERT INTO mh_customer_links
        (account_id,store_id,customer_id)
    VALUES
        (v_account,v_store,v_customer);

    SELECT 'T01 Valid scoped relationship' AS test,
           'PASS' AS result;

    SET v_errno=0;
    BEGIN
        DECLARE CONTINUE HANDLER FOR 1452 SET v_errno=1452;

        INSERT INTO mh_customer_links
            (account_id,store_id,customer_id)
        VALUES
            (v_account,v_other_store,v_customer);
    END;

    SELECT 'T02 Cross-store link' AS test,
           IF(v_errno=1452,'PASS','FAIL') AS result,
           v_errno AS error_code;

    SET v_errno=0;
    BEGIN
        DECLARE CONTINUE HANDLER FOR 1452 SET v_errno=1452;

        INSERT INTO customers
            (tenant_id,store_id,email,first_name,
             last_name,country_code,created_at)
        VALUES
            (v_other_tenant,v_store,
             CONCAT('bad-',v_email),'T13','Invalid','PS',NOW());
    END;

    SELECT 'T03 Cross-tenant customer' AS test,
           IF(v_errno=1452,'PASS','FAIL') AS result,
           v_errno AS error_code;

    SET v_errno=0;
    BEGIN
        DECLARE CONTINUE HANDLER FOR 1452 SET v_errno=1452;

        UPDATE customers
        SET tenant_id=v_other_tenant
        WHERE id=v_customer;
    END;

    SELECT 'T04 Cross-tenant update' AS test,
           IF(v_errno=1452,'PASS','FAIL') AS result,
           v_errno AS error_code;

    SET v_errno=0;
    BEGIN
        DECLARE CONTINUE HANDLER FOR 1451 SET v_errno=1451;

        UPDATE customers
        SET store_id=v_other_store,
            tenant_id=(SELECT tenant_id FROM stores
                       WHERE id=v_other_store)
        WHERE id=v_customer;
    END;

    SELECT 'T05 Linked customer scope mutation' AS test,
           IF(v_errno=1451,'PASS','FAIL') AS result,
           v_errno AS error_code;

    ROLLBACK;

    SELECT 'T06 Rollback cleanup' AS test,
        IF(
            (SELECT COUNT(*) FROM mh_accounts
             WHERE id=v_account)=0
            AND
            (SELECT COUNT(*) FROM customers
             WHERE id=v_customer)=0
            AND
            (SELECT COUNT(*) FROM mh_customer_links
             WHERE account_id=v_account)=0,
            'PASS','FAIL'
        ) AS result;
END//

DELIMITER ;

CALL mh_013_full_integrity_test();

DROP PROCEDURE mh_013_full_integrity_test;

SELECT COUNT(*) AS final_customer_count FROM customers;

SELECT store_id,is_active
FROM mh_store_access
ORDER BY store_id;

SELECT COUNT(*) AS remaining_test_accounts
FROM mh_accounts WHERE email LIKE 't13-%';

SELECT COUNT(*) AS remaining_test_customers
FROM customers WHERE email LIKE 't13-%';

SELECT COUNT(*) AS remaining_test_procedures
FROM information_schema.routines
WHERE ROUTINE_SCHEMA=DATABASE()
AND ROUTINE_NAME='mh_013_full_integrity_test';
