const above = (value, threshold) =>
  Number.isFinite(value)
    ? value > threshold
    : null;

module.exports = [
  {
    id: 'slow-queries',
    name: 'High query latency',
    severity: 'warning',
    durationMs: 300000,
    evaluate: m => above(m.p95Ms, 50)
  },
  {
    id: 'long-transaction',
    name: 'Long running transaction',
    severity: 'warning',
    durationMs: 0,
    evaluate: m =>
      above(m.longestTransactionSeconds, 60)
  },
  {
    id: 'disk-usage',
    name: 'High disk usage',
    severity: 'critical',
    durationMs: 0,
    evaluate: m => above(m.diskUsagePercent, 85)
  },
  {
    id: 'replica-lag',
    name: 'High replication lag',
    severity: 'warning',
    durationMs: 300000,
    evaluate: m => above(m.replicaLagSeconds, 30)
  },
  {
    id: 'replica-failure',
    name: 'Replication unhealthy',
    severity: 'critical',
    durationMs: 15000,
    evaluate: m => {
      if (['healthy', 'lagging'].includes(m.replicaStatus)) {
        return false;
      }

      if ([
        'degraded',
        'unavailable',
        'misconfigured'
      ].includes(m.replicaStatus)) {
        return true;
      }

      return null;
    }
  },
  {
    id: 'high-connections',
    name: 'High connection usage',
    severity: 'warning',
    durationMs: 60000,
    evaluate: m =>
      above(m.connectionUsagePercent, 90)
  },
  {
    id: 'collector-failure',
    name: 'Database metrics unavailable',
    severity: 'critical',
    durationMs: 20000,
    evaluate: m =>
      typeof m.collectorUnavailable === 'boolean'
        ? m.collectorUnavailable
        : null
  }
];
