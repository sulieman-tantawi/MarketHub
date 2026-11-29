const pool = require('../../config/database');

async function checkDatabase() {
  const start = process.hrtime.bigint();

  try {
    await pool.query({
      sql: 'SELECT 1 AS health',
      timeout: 3000
    });

    return {
      status: 'connected',
      responseTime: Number((
        Number(process.hrtime.bigint() - start) / 1e6
      ).toFixed(2))
    };
  } catch {
    return {
      status: 'disconnected',
      responseTime: null
    };
  }
}

module.exports = { checkDatabase };
