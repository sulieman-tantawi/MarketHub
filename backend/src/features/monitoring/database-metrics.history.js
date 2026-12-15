const HISTORY_WINDOW_MS = 60 * 60 * 1000;
const MAX_SAMPLES = 721;

function validNumber(value) {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0;
}

function rate(previous, current, seconds) {
  if (
    !validNumber(previous) ||
    !validNumber(current) ||
    !Number.isFinite(seconds) ||
    seconds <= 0 ||
    current < previous
  ) {
    return null;
  }

  return Number(
    ((current - previous) / seconds).toFixed(3)
  );
}

function histogramP95(previous, current) {
  if (
    !Array.isArray(previous) ||
    !Array.isArray(current) ||
    previous.length !== current.length ||
    !current.length
  ) {
    return { p95Ms: null, statementCount: null };
  }

  const deltas = [];

  for (let i = 0; i < current.length; i++) {
    const before = previous[i];
    const after = current[i];

    if (
      before.bucket !== after.bucket ||
      before.upperBoundPs !== after.upperBoundPs ||
      !validNumber(before.count) ||
      !validNumber(after.count) ||
      !validNumber(after.upperBoundPs) ||
      after.count < before.count
    ) {
      return { p95Ms: null, statementCount: null };
    }

    deltas.push({
      upperBoundPs: after.upperBoundPs,
      count: after.count - before.count
    });
  }

  const total = deltas.reduce(
    (sum, bucket) => sum + bucket.count, 0
  );

  if (!total) {
    return { p95Ms: null, statementCount: 0 };
  }

  const target = Math.ceil(total * 0.95);
  let cumulative = 0;

  for (const bucket of deltas) {
    cumulative += bucket.count;

    if (cumulative >= target) {
      return {
        p95Ms: Number(
          (bucket.upperBoundPs / 1e9).toFixed(3)
        ),
        statementCount: total
      };
    }
  }

  return { p95Ms: null, statementCount: total };
}

function calculateInterval(previous, current) {
  const empty = {
    intervalSeconds: null,
    queriesPerSecond: null,
    questionsPerSecond: null,
    transactionsPerSecond: null,
    slowQueriesPerSecond: null,
    abortedConnectionsPerSecond: null,
    lockWaitsPerSecond: null,
    p95Ms: null,
    statementCount: null
  };

  if (!previous) return empty;

  if (
    previous.server.uuid !== current.server.uuid ||
    !validNumber(previous.counters.uptime) ||
    !validNumber(current.counters.uptime) ||
    current.counters.uptime < previous.counters.uptime
  ) {
    return empty;
  }

  const seconds = (
    Date.parse(current.timestamp) -
    Date.parse(previous.timestamp)
  ) / 1000;

  if (!Number.isFinite(seconds) || seconds <= 0) {
    return empty;
  }

  const before = previous.counters;
  const after = current.counters;

  return {
    intervalSeconds: seconds,

    queriesPerSecond:
      rate(before.queries, after.queries, seconds),

    questionsPerSecond:
      rate(before.questions, after.questions, seconds),

    transactionsPerSecond:
      rate(before.transactions, after.transactions, seconds),

    slowQueriesPerSecond:
      rate(before.slowQueries, after.slowQueries, seconds),

    abortedConnectionsPerSecond:
      rate(
        before.abortedConnections,
        after.abortedConnections,
        seconds
      ),

    lockWaitsPerSecond:
      rate(before.rowLockWaits, after.rowLockWaits, seconds),

    ...histogramP95(
      previous.histogram,
      current.histogram
    )
  };
}

function createMetricsHistory() {
  let previous = null;
  let latest = null;
  let history = [];

  function add(sample) {
    const time = Date.parse(sample.timestamp);

    if (!Number.isFinite(time)) {
      throw new Error('Invalid sample timestamp');
    }

    if (
      previous &&
      time <= Date.parse(previous.timestamp)
    ) {
      throw new Error('Out-of-order sample');
    }

    const interval = calculateInterval(previous, sample);

    const point = {
      timestamp: sample.timestamp,
      ...interval,
      ...sample.saturation,
      maxConnections: sample.server.maxConnections
    };

    history.push(point);

    history = history.filter(item =>
      Date.parse(item.timestamp) >=
        time - HISTORY_WINDOW_MS
    ).slice(-MAX_SAMPLES);

    const { histogram, ...summary } = sample;

    latest = { ...summary, interval };
    previous = sample;

    return latest;
  }

  function snapshot() {
    return {
      latest,
      history: history.slice(),
      sampleCount: history.length,
      windowMinutes: 60
    };
  }

  function reset() {
    previous = null;
    latest = null;
    history = [];
  }

  return { add, snapshot, reset };
}

module.exports = {
  rate,
  histogramP95,
  calculateInterval,
  createMetricsHistory
};
