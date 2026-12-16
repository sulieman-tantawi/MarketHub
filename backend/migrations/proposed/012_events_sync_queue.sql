-- Proposal: append-only events synchronization.
-- Install during a coordinated pause of event writers.
-- Requires initial source/target reconciliation.

CREATE TABLE events_sync_queue (
    event_id BIGINT UNSIGNED NOT NULL,
    queued_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (event_id)
) ENGINE=InnoDB;

CREATE TABLE events_sync_state (
    id TINYINT UNSIGNED PRIMARY KEY,
    processed_rows BIGINT UNSIGNED NOT NULL DEFAULT 0,
    last_success_at DATETIME(6) NULL,
    last_batch_rows INT UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB;

INSERT INTO events_sync_state (id) VALUES (1);

CREATE TRIGGER events_sync_enqueue
AFTER INSERT ON events
FOR EACH ROW
INSERT INTO events_sync_queue (event_id)
VALUES (NEW.id);

DELIMITER $$

CREATE PROCEDURE sync_partitioned_events()
SQL SECURITY DEFINER
BEGIN
    DECLARE v_locked INT DEFAULT 0;
    DECLARE v_rows INT DEFAULT 0;
    DECLARE v_copied INT DEFAULT 0;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        DROP TEMPORARY TABLE IF EXISTS sync_batch;
        IF v_locked = 1 THEN
            DO RELEASE_LOCK('markethub_events_sync');
        END IF;
        RESIGNAL;
    END;

    SELECT GET_LOCK('markethub_events_sync',0)
    INTO v_locked;

    IF v_locked = 1 THEN

        CREATE TEMPORARY TABLE sync_batch (
            event_id BIGINT UNSIGNED PRIMARY KEY
        ) ENGINE=InnoDB;

        SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
        START TRANSACTION;

        INSERT INTO sync_batch
        SELECT event_id
        FROM events_sync_queue
        ORDER BY event_id
        LIMIT 5000;

        SET v_rows = ROW_COUNT();

        INSERT INTO events_partitioned
        SELECT e.*
        FROM events e
        JOIN sync_batch b ON b.event_id = e.id
        ON DUPLICATE KEY UPDATE
            id = events_partitioned.id;

        SELECT COUNT(*) INTO v_copied
        FROM sync_batch b
        JOIN events e ON e.id = b.event_id
        JOIN events_partitioned p
          ON p.id = e.id
         AND p.occurred_at = e.occurred_at;

        IF v_copied <> v_rows THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Event synchronization incomplete';
        END IF;

        DELETE q
        FROM events_sync_queue q
        JOIN sync_batch b ON b.event_id = q.event_id;

        UPDATE events_sync_state
        SET processed_rows = processed_rows + v_rows,
            last_success_at = NOW(6),
            last_batch_rows = v_rows
        WHERE id = 1;

        COMMIT;

        DROP TEMPORARY TABLE sync_batch;
        DO RELEASE_LOCK('markethub_events_sync');

    END IF;
END$$

CREATE EVENT events_partitioned_sync_job
ON SCHEDULE EVERY 1 MINUTE
ON COMPLETION PRESERVE
DISABLE
DO CALL sync_partitioned_events()$$

DELIMITER ;
