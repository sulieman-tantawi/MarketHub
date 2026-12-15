const mysql = require('mysql2/promise');

const {
  collectDatabaseMetrics
} = require('./database-metrics.repository');

const {
  createMetricsHistory
} = require('./database-metrics.history');


const {
  collectInfrastructure,
  stopInfrastructure
} = require('./infrastructure-metrics');

const history = createMetricsHistory();

const { createAlertEngine } = require('./alert-engine');


const { createAlertJournal } = require('./alert-journal');

let journal = null;
let journalDay = null;

function persistAlertEvent(event) {
  const directory = process.env.MONITOR_ALERT_LOG_DIR;

  if (!directory) return;

  if (!journal) {
    journal = createAlertJournal(directory);
  }

  journal.append(event);

  const day = event.timestamp.slice(0, 10);

  if (journalDay !== day) {
    journal.prune();
    journalDay = day;
  }
}

const alertEngine = createAlertEngine({
  onEvent: event => {
    console.log(
      '[DATABASE_ALERT]',
      JSON.stringify(event)
    );
    persistAlertEvent(event);
  }
});

let alertTimer = null;
let lastAlertSample = null;

function evaluateAlerts(metrics) {
  alertEngine.evaluate(metrics);
}

function checkCollectorHealth() {
  if (!running) return;

  const now = Date.now();

  const reference = Date.parse(
    lastSuccessAt || lastAttemptAt
  );

  const unavailable =
    status === 'unavailable' ||
    (
      Number.isFinite(reference) &&
      now - reference > STALE_AFTER_MS
    );

  if (unavailable) {
    evaluateAlerts({
      collectorUnavailable: true
    });
  }
}

const INTERVAL_MS = 5000;
const STALE_AFTER_MS = 20000;

let pool = null;
let timer = null;
let inFlight = null;
let running = false;
let status = 'disabled';
let lastAttemptAt = null;
let lastSuccessAt = null;
let lastError = null;
let consecutiveFailures = 0;

async function collect() {
  lastAttemptAt = new Date().toISOString();

  try {
    const sample = await collectDatabaseMetrics(
      pool,
      process.env.MONITOR_DB_SCHEMA
    );


const infrastructure = await collectInfrastructure();

    sample.saturation = {
      ...sample.saturation,
      ...infrastructure,
      connectionUsagePercent:
        sample.server.maxConnections > 0 &&
        sample.saturation.threadsConnected != null
          ? Number((
              sample.saturation.threadsConnected /
              sample.server.maxConnections * 100
            ).toFixed(2))
          : null
    };

    const latest = history.add(sample);

    lastAlertSample = latest;

    lastSuccessAt = sample.timestamp;
    lastError = null;
    consecutiveFailures = 0;
    status = 'healthy';

    evaluateAlerts({
      ...lastAlertSample.interval,
      ...lastAlertSample.saturation,
      collectorUnavailable: false
    });

  } catch (error) {
    consecutiveFailures++;
    status = 'unavailable';

    lastError = /^[A-Z0-9_]+$/.test(error.code || '')
      ? error.code
      : 'COLLECTION_FAILED';
  }
}

function schedule() {
  if (!running) return;

  inFlight = collect().finally(() => {
    inFlight = null;

    if (running) {
      timer = setTimeout(schedule, INTERVAL_MS);
      timer.unref();
    }
  });
}

function start() {
  if (running || pool) return false;

  if (process.env.MONITOR_DB_ENABLED !== 'true') {
    status = 'disabled';
    return false;
  }

  const required = [
    'MONITOR_DB_HOST',
    'MONITOR_DB_USER',
    'MONITOR_DB_PASSWORD',
    'MONITOR_DB_SCHEMA'
  ];

  if (required.some(key => !process.env[key])) {
    status = 'misconfigured';
    lastError = 'MISSING_MONITOR_CONFIGURATION';
    return false;
  }

  history.reset();
  alertEngine.reset();
  lastAlertSample = null;
  lastAttemptAt = null;
  lastSuccessAt = null;
  lastError = null;
  consecutiveFailures = 0;

  pool = mysql.createPool({
    host: process.env.MONITOR_DB_HOST,
    port: Number(process.env.MONITOR_DB_PORT || 3306),
    user: process.env.MONITOR_DB_USER,
    password: process.env.MONITOR_DB_PASSWORD,
    connectionLimit: 2,
    queueLimit: 5,
    connectTimeout: 3000
  });

  running = true;
  status = 'warming_up';

  alertTimer = setInterval(
    checkCollectorHealth,
    INTERVAL_MS
  );

  alertTimer.unref();

  schedule();

  return true;
}

function getSnapshot() {
  const ageMs = lastSuccessAt
    ? Math.max(0, Date.now() - Date.parse(lastSuccessAt))
    : null;

  const stale = ageMs === null ||
    ageMs > STALE_AFTER_MS;

  const effectiveStatus =
    status === 'healthy' && stale
      ? 'stale'
      : status;

  return {
    status: effectiveStatus,
    running,
    intervalMs: INTERVAL_MS,
    lastAttemptAt,
    lastSuccessAt,
    lastError,
    consecutiveFailures,
    ageMs,
    stale,
    ...history.snapshot(),
    alerting: alertEngine.snapshot()
  };
}

async function stop() {
  running = false;

  clearInterval(alertTimer);
  alertTimer = null;

  clearTimeout(timer);
  timer = null;

  if (inFlight) {
    await inFlight;
  }

  if (pool) {
    await pool.end();
    pool = null;
  }

  await stopInfrastructure();

  status = 'stopped';
}

module.exports = {
  start,
  stop,
  getSnapshot
};
