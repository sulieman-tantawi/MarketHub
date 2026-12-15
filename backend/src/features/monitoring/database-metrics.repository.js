const STATUS_NAMES = [
  'Uptime',
  'Questions',
  'Queries',
  'Threads_connected',
  'Threads_running',
  'Connections',
  'Aborted_connects',
  'Slow_queries',
  'Innodb_row_lock_current_waits',
  'Innodb_row_lock_waits',
  'Innodb_row_lock_time',
  'Innodb_buffer_pool_reads',
  'Innodb_buffer_pool_read_requests'
];

function numberOrNull(value) {
  if (value === null || value === undefined) {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

async function query(pool, sql, values = []) {
  const [rows] = await pool.query({
    sql,
    values,
    timeout: 5000
  });

  return rows;
}

async function collectDatabaseMetrics(pool, schema) {
  const started = Date.now();

  const placeholders = STATUS_NAMES
    .map(() => '?')
    .join(',');

  const statusRows = await query(pool, `
    SELECT VARIABLE_NAME, VARIABLE_VALUE
    FROM performance_schema.global_status
    WHERE VARIABLE_NAME IN (${placeholders})
  `, STATUS_NAMES);

  const status = Object.fromEntries(
    statusRows.map(row => [
      row.VARIABLE_NAME,
      numberOrNull(row.VARIABLE_VALUE)
    ])
  );

  const [server] = await query(pool, `
    SELECT
      @@server_id AS serverId,
      @@server_uuid AS serverUuid,
      @@max_connections AS maxConnections,
      @@performance_schema AS performanceSchema
  `);

  const [transactions] = await query(pool, `
    SELECT
      COUNT(*) AS openTransactions,
      COALESCE(MAX(
        TIMESTAMPDIFF(SECOND, trx_started, NOW())
      ), 0) AS longestTransactionSeconds
    FROM information_schema.innodb_trx
  `);

  const [transactionCounters] = await query(pool, `
    SELECT
      COUNT_STAR AS totalTransactions,
      COUNT_READ_WRITE AS readWriteTransactions,
      COUNT_READ_ONLY AS readOnlyTransactions
    FROM performance_schema
      .events_transactions_summary_global_by_event_name
    WHERE EVENT_NAME = 'transaction'
  `);

  const [locks] = await query(pool, `
    SELECT COUNT(*) AS activeLockWaits
    FROM performance_schema.data_lock_waits
  `);

  const histogram = await query(pool, `
    SELECT
      BUCKET_NUMBER AS bucket,
      BUCKET_TIMER_HIGH AS upperBoundPs,
      COUNT_BUCKET AS count
    FROM performance_schema
      .events_statements_histogram_global
    ORDER BY BUCKET_NUMBER
  `);

  const topQueries = await query(pool, `
    SELECT
      DIGEST AS digest,
      COUNT_STAR AS executions,
      ROUND(SUM_TIMER_WAIT / 1e12, 3)
        AS totalSeconds,
      ROUND(AVG_TIMER_WAIT / 1e9, 3)
        AS averageMs,
      ROUND(QUANTILE_95 / 1e9, 3)
        AS historicalP95Ms,
      SUM_ROWS_EXAMINED AS rowsExamined,
      SUM_ROWS_SENT AS rowsSent
    FROM performance_schema
      .events_statements_summary_by_digest
    WHERE SCHEMA_NAME = ?
      AND DIGEST IS NOT NULL
    ORDER BY SUM_TIMER_WAIT DESC
    LIMIT 10
  `, [schema]);

  const reads = status.Innodb_buffer_pool_reads;
  const requests =
    status.Innodb_buffer_pool_read_requests;

  const bufferPoolHitRatio =
    reads !== null &&
    reads !== undefined &&
    requests > 0 &&
    reads <= requests
      ? Number(
          ((1 - reads / requests) * 100)
            .toFixed(4)
        )
      : null;

  return {
    timestamp: new Date().toISOString(),
    collectionDurationMs: Date.now() - started,

    server: {
      id: numberOrNull(server.serverId),
      uuid: server.serverUuid,
      maxConnections:
        numberOrNull(server.maxConnections),
      performanceSchema:
        Boolean(Number(server.performanceSchema))
    },

    counters: {
      uptime: status.Uptime ?? null,
      questions: status.Questions ?? null,
      queries: status.Queries ?? null,
      transactions: numberOrNull(
        transactionCounters?.totalTransactions
      ),
      slowQueries: status.Slow_queries ?? null,
      connections: status.Connections ?? null,
      abortedConnections:
        status.Aborted_connects ?? null,
      rowLockWaits:
        status.Innodb_row_lock_waits ?? null,
      rowLockTimeMs:
        status.Innodb_row_lock_time ?? null
    },

    saturation: {
      threadsConnected:
        status.Threads_connected ?? null,
      threadsRunning:
        status.Threads_running ?? null,
      openTransactions: numberOrNull(
        transactions.openTransactions
      ),
      longestTransactionSeconds: numberOrNull(
        transactions.longestTransactionSeconds
      ),
      activeLockWaits: numberOrNull(
        locks.activeLockWaits
      ),
      bufferPoolHitRatio
    },

    histogram: histogram.map(row => ({
      bucket: numberOrNull(row.bucket),
      upperBoundPs:
        numberOrNull(row.upperBoundPs),
      count: numberOrNull(row.count)
    })),

    topQueries
  };
}

module.exports = {
  collectDatabaseMetrics
};
