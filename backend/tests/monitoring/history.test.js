const test = require('node:test');
const assert = require('node:assert/strict');

const {
  rate,
  histogramP95,
  calculateInterval,
  createMetricsHistory
} = require(
  '../../src/features/monitoring/database-metrics.history'
);

function sample(seconds, count, uptime = seconds + 100) {
  return {
    timestamp: new Date(seconds * 1000).toISOString(),
    server: {
      uuid: 'test-server',
      maxConnections: 300
    },
    counters: {
      uptime,
      queries: count,
      questions: count,
      transactions: count,
      slowQueries: count,
      abortedConnections: count,
      rowLockWaits: count
    },
    saturation: {
      threadsRunning: 3,
      threadsConnected: 2
    },
    histogram: [
      {
        bucket: 0,
        upperBoundPs: 1e9,
        count
      },
      {
        bucket: 1,
        upperBoundPs: 10e9,
        count
      }
    ]
  };
}

test('counter delta divided by elapsed time', () => {
  assert.equal(rate(100, 150, 5), 10);
});

test('counter reset returns unknown', () => {
  assert.equal(rate(150, 10, 5), null);
});

test('missing counters return unknown', () => {
  assert.equal(rate(null, 10, 5), null);
});

test('invalid interval returns unknown', () => {
  assert.equal(rate(10, 20, 0), null);
});

test('p95 calculated from histogram differences', () => {
  const before = sample(0, 100).histogram;
  const after = sample(5, 100).histogram;

  after[0].count += 94;
  after[1].count += 6;

  assert.deepEqual(
    histogramP95(before, after),
    { p95Ms: 10, statementCount: 100 }
  );
});

test('empty interval does not report fake latency', () => {
  const buckets = sample(0, 100).histogram;

  assert.deepEqual(
    histogramP95(buckets, buckets),
    { p95Ms: null, statementCount: 0 }
  );
});

test('histogram reset is detected', () => {
  assert.equal(
    histogramP95(
      sample(0, 100).histogram,
      sample(5, 10).histogram
    ).p95Ms,
    null
  );
});

test('server restart invalidates interval', () => {
  const result = calculateInterval(
    sample(0, 100, 500),
    sample(5, 200, 2)
  );

  assert.equal(result.queriesPerSecond, null);
});

test('server identity change invalidates interval', () => {
  const before = sample(0, 100);
  const after = sample(5, 200);

  after.server.uuid = 'another-server';

  assert.equal(
    calculateInterval(before, after).p95Ms,
    null
  );
});

test('first sample has no calculated rate', () => {
  const history = createMetricsHistory();

  history.add(sample(0, 100));

  assert.equal(
    history.snapshot().latest.interval.queriesPerSecond,
    null
  );
});

test('second sample produces actual rates', () => {
  const history = createMetricsHistory();

  history.add(sample(0, 100));
  history.add(sample(5, 150));

  assert.equal(
    history.snapshot().latest.interval.queriesPerSecond,
    10
  );
});

test('history is limited to one hour', () => {
  const history = createMetricsHistory();

  for (let i = 0; i < 1000; i++) {
    history.add(sample(i * 5, i * 10));
  }

  const result = history.snapshot();

  assert.equal(result.sampleCount, 721);

  const first = Date.parse(result.history[0].timestamp);
  const last = Date.parse(
    result.history.at(-1).timestamp
  );

  assert.ok(last - first <= 3600000);
});

test('duplicate timestamps are rejected', () => {
  const history = createMetricsHistory();

  history.add(sample(0, 100));

  assert.throws(
    () => history.add(sample(0, 200)),
    /Out-of-order/
  );
});

test('raw histogram is excluded from public snapshot', () => {
  const history = createMetricsHistory();

  history.add(sample(0, 100));

  assert.equal(
    history.snapshot().latest.histogram,
    undefined
  );
});

test('history reset clears previous state', () => {
  const history = createMetricsHistory();

  history.add(sample(0, 100));
  history.reset();

  assert.equal(history.snapshot().sampleCount, 0);
  assert.equal(history.snapshot().latest, null);
});
