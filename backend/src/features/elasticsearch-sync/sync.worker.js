const pool = require('../../config/database');
const { syncProduct } = require('./sync.service');

const BATCH_SIZE = 50;
const POLL_INTERVAL = 2000;

let running = true;

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function processBatch() {
  const [events] = await pool.query(
    `SELECT
       CAST(id AS CHAR) AS id,
       CAST(product_id AS CHAR) AS product_id,
       operation,
       attempts
     FROM product_sync_outbox
     WHERE status = 'pending'
       AND next_attempt_at <= NOW(6)
     ORDER BY product_sync_outbox.id ASC
     LIMIT ?`,
    [BATCH_SIZE]
  );

  for (const event of events) {
    if (!running) break;

    try {
      const action = await syncProduct(event.product_id);

      await pool.query(
        `UPDATE product_sync_outbox
         SET status = 'processed',
             processed_at = NOW(6),
             last_error = NULL
         WHERE id = ?`,
        [event.id]
      );

      console.log(
        `[SYNC] ${action} product ${event.product_id}`
      );

    } catch (error) {
      const attempts = Number(event.attempts) + 1;

      const delay = Math.min(
        300,
        2 ** Math.min(attempts, 9)
      );

      await pool.query(
        `UPDATE product_sync_outbox
         SET attempts = ?,
             last_error = ?,
             next_attempt_at =
               DATE_ADD(NOW(6), INTERVAL ? SECOND)
         WHERE id = ?`,
        [
          attempts,
          String(error.message).slice(0, 2000),
          delay,
          event.id
        ]
      );

      console.error(
        `[RETRY] Product ${event.product_id}`,
        `Attempt ${attempts}, retry in ${delay}s`
      );
    }
  }
}

async function startWorker() {
  console.log('[SYNC] Worker started');

  while (running) {
    try {
      await processBatch();
    } catch (error) {
      console.error('[SYNC ERROR]', error.message);
    }

    if (running) await sleep(POLL_INTERVAL);
  }
}

function stopWorker() {
  running = false;
}

module.exports = {
  startWorker,
  stopWorker
};
