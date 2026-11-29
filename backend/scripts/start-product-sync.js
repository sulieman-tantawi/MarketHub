require('dotenv').config();

const pool = require('../src/config/database');
const client = require('../src/config/elasticsearch');

const {
  ensureProductIndex
} = require('../src/features/elasticsearch-sync/product.mapping');

const {
  startWorker,
  stopWorker
} = require('../src/features/elasticsearch-sync/sync.worker');

process.on('SIGINT', stopWorker);
process.on('SIGTERM', stopWorker);

(async () => {
  let connection;
  let locked = false;

  try {
    connection = await pool.getConnection();

    const [[result]] = await connection.query(
      "SELECT GET_LOCK('shopdb_product_sync_worker', 0) AS acquired"
    );

    locked = Number(result.acquired) === 1;

    if (!locked) {
      throw new Error('Another sync worker is running');
    }

    connection.on('error', () => {
      stopWorker();
      process.exitCode = 1;
    });

    await ensureProductIndex();
    await startWorker();

  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;

  } finally {
    if (connection) {
      if (locked) {
        await connection.query(
          "SELECT RELEASE_LOCK('shopdb_product_sync_worker')"
        ).catch(() => {});
      }

      connection.release();
    }

    await Promise.allSettled([
      pool.end(),
      client.close()
    ]);
  }
})();
