const { checkDatabase } = require('./monitoring.repository');
const { getMetrics } = require('./monitoring.middleware');
const databaseMonitor = require('./database-monitor.service');

async function getDashboard() {
  const database = await checkDatabase();
  const memory = process.memoryUsage();

  return {
    system: {
      status: database.status === 'connected'
        ? 'operational'
        : 'degraded',

      api: 'online',
      uptime: Math.floor(process.uptime()),

      memoryUsageMB: Number((
        memory.rss / 1024 / 1024
      ).toFixed(2)),

      timestamp: new Date().toISOString()
    },

    database,
    metrics: getMetrics(),
    databaseOperations: databaseMonitor.getSnapshot()
  };
}

module.exports = { getDashboard };
