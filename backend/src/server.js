require('dotenv').config();

const app = require('./app');
const pool = require('./config/database');
const client = require('./config/elasticsearch');

const {
  startLogging,
  stopLogging
} = require('./features/centralized-logging/log.service');

const PORT = Number(process.env.PORT || 5000);

let server;
let shuttingDown = false;

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;

  console.log(`[SERVER] Received ${signal}`);

  const timeout = setTimeout(() => {
    console.error('[SERVER] Shutdown timeout');
    process.exit(1);
  }, 25000);

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close(error => {
          if (error) reject(error);
          else resolve();
        });
      });
    }

    const drained = await stopLogging();

    await Promise.allSettled([
      pool.end(),
      client.close()
    ]);

    console.log('[SERVER] Shutdown completed');

    process.exitCode = drained ? 0 : 1;

  } catch (error) {
    console.error('[SERVER]', error.message);
    process.exitCode = 1;
  } finally {
    clearTimeout(timeout);
  }
}

async function startServer() {
  try {
    const [rows] = await pool.query(
      'SELECT DATABASE() AS db'
    );

    console.log(`Connected to MySQL: ${rows[0].db}`);

    startLogging();

    server = app.listen(PORT, () => {
      console.log(`MarketHub API running on port ${PORT}`);
    });

  } catch (error) {
    console.error('[SERVER]', error.message);
    process.exit(1);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
