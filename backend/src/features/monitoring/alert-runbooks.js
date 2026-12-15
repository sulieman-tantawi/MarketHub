module.exports = {
  'slow-queries': {
    condition: 'Query p95 > 50 ms for 5 minutes',
    checks: [
      'Check statement count and current query traffic.',
      'Inspect top query digests by total execution time.',
      'Inspect execution plans and rows examined.'
    ],
    action:
      'Identify the expensive query and test an indexing or query optimization in staging.',
    recovery:
      'Verify p95 returns to 50 ms or below under comparable traffic.'
  },

  'long-transaction': {
    condition: 'Longest transaction > 60 seconds',
    checks: [
      'Inspect information_schema.innodb_trx.',
      'Identify the owning application session.',
      'Check lock waits and transaction activity.'
    ],
    action:
      'Coordinate with the transaction owner. Shorten transaction scope or batch large operations.',
    recovery:
      'Verify transaction age returns to 60 seconds or below.'
  },

  'disk-usage': {
    condition: 'Database filesystem usage > 85%',
    checks: [
      'Check filesystem usage with df -h.',
      'Inspect database, backup and binary log sizes.',
      'Check retention policies and recent growth.'
    ],
    action:
      'Expand storage or safely remove verified expired backups. Never manually delete MySQL data files or required binary logs.',
    recovery:
      'Verify filesystem usage returns to 85% or below.'
  },

  'replica-lag': {
    condition: 'Replica lag > 30 seconds for 5 minutes',
    checks: [
      'Inspect SHOW REPLICA STATUS.',
      'Check replication errors and worker activity.',
      'Inspect large transactions and replica resource usage.'
    ],
    action:
      'Route freshness-sensitive reads to the primary and investigate replication bottlenecks.',
    recovery:
      'Verify replication threads are healthy and lag returns to 30 seconds or below.'
  },

  'replica-failure': {
    condition: 'Replication unhealthy for 15 seconds',
    checks: [
      'Check replica connectivity and container status.',
      'Inspect IO and SQL thread states and errors.',
      'Verify source identity, GTID and read-only protection.'
    ],
    action:
      'Keep application reads on the primary until the replication fault is diagnosed and corrected.',
    recovery:
      'Verify replica identity, protection, running threads and zero replication errors.'
  },

  'high-connections': {
    condition: 'Connection usage > 90% for 60 seconds',
    checks: [
      'Inspect Threads_connected and max_connections.',
      'Inspect active and idle sessions.',
      'Check application connection pool configuration.'
    ],
    action:
      'Investigate connection leaks and excessive pool sizes before increasing connection limits.',
    recovery:
      'Verify connection usage returns to 90% or below.'
  },

  'collector-failure': {
    condition: 'Collector unavailable for 20 seconds',
    checks: [
      'Check the last successful collection timestamp.',
      'Inspect sanitized collector error codes.',
      'Verify database connectivity and monitor permissions.'
    ],
    action:
      'Restore collector connectivity or configuration without granting unnecessary privileges.',
    recovery:
      'Verify fresh successful samples and normal collector status.'
  }
};
