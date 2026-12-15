const test = require('node:test');
const assert = require('node:assert/strict');

const {
  createAlertEngine
} = require(
  '../../src/features/monitoring/alert-engine'
);

const baseline = {
  p95Ms: 2,
  longestTransactionSeconds: 0,
  diskUsagePercent: 5,
  replicaLagSeconds: 0,
  replicaStatus: 'healthy',
  connectionUsagePercent: 1,
  collectorUnavailable: false
};

function state(engine, id) {
  return engine.snapshot().alerts.find(
    alert => alert.id === id
  );
}

function sample(engine, values, start, end) {
  for (let now = start; now <= end; now += 5000) {
    engine.evaluate({ ...baseline, ...values }, now);
  }
}

test('healthy metrics produce no active alerts', () => {
  const e = createAlertEngine();
  e.evaluate(baseline, 0);
  assert.equal(e.snapshot().activeCount, 0);
});

test('slow queries require five continuous minutes', () => {
  const e = createAlertEngine();

  sample(e, { p95Ms: 80 }, 0, 295000);
  assert.equal(state(e, 'slow-queries').status, 'pending');

  sample(e, { p95Ms: 80 }, 300000, 300000);
  assert.equal(state(e, 'slow-queries').status, 'firing');
});

test('temporary latency spike does not fire', () => {
  const e = createAlertEngine();

  sample(e, { p95Ms: 80 }, 0, 100000);
  e.evaluate(baseline, 105000);

  assert.equal(state(e, 'slow-queries').status, 'normal');
  assert.equal(e.snapshot().events.length, 0);
});

test('long transaction fires immediately', () => {
  const e = createAlertEngine();

  e.evaluate({
    ...baseline,
    longestTransactionSeconds: 61
  }, 0);

  assert.equal(
    state(e, 'long-transaction').status,
    'firing'
  );
});

test('disk above 85 percent fires immediately', () => {
  const e = createAlertEngine();

  e.evaluate({
    ...baseline,
    diskUsagePercent: 86
  }, 0);

  assert.equal(state(e, 'disk-usage').status, 'firing');
});

test('replica lag requires five minutes', () => {
  const e = createAlertEngine();

  sample(e, {
    replicaLagSeconds: 35,
    replicaStatus: 'lagging'
  }, 0, 300000);

  assert.equal(state(e, 'replica-lag').status, 'firing');
});

test('replication failure requires 15 seconds', () => {
  const e = createAlertEngine();

  sample(e, { replicaStatus: 'degraded' }, 0, 10000);
  assert.equal(
    state(e, 'replica-failure').status,
    'pending'
  );

  sample(e, { replicaStatus: 'degraded' }, 15000, 15000);
  assert.equal(
    state(e, 'replica-failure').status,
    'firing'
  );
});

test('high connections require one minute', () => {
  const e = createAlertEngine();

  sample(e, { connectionUsagePercent: 95 }, 0, 60000);

  assert.equal(
    state(e, 'high-connections').status,
    'firing'
  );
});

test('collector failure requires 20 seconds', () => {
  const e = createAlertEngine();

  sample(e, { collectorUnavailable: true }, 0, 20000);

  assert.equal(
    state(e, 'collector-failure').status,
    'firing'
  );
});

test('repeated evaluations do not duplicate alerts', () => {
  const e = createAlertEngine();

  sample(e, { diskUsagePercent: 95 }, 0, 30000);

  assert.equal(e.snapshot().events.length, 1);
});

test('recovery produces one resolved event', () => {
  const e = createAlertEngine();

  e.evaluate({ ...baseline, diskUsagePercent: 95 }, 0);
  e.evaluate(baseline, 5000);
  e.evaluate(baseline, 10000);

  assert.deepEqual(
    e.snapshot().events.map(event => event.type),
    ['firing', 'resolved']
  );
});

test('missing data is not treated as healthy', () => {
  const e = createAlertEngine();

  e.evaluate({ ...baseline, diskUsagePercent: 95 }, 0);
  e.evaluate({ ...baseline, diskUsagePercent: null }, 5000);

  const alert = state(e, 'disk-usage');

  assert.equal(alert.status, 'firing');
  assert.equal(alert.dataAvailable, false);
  assert.equal(e.snapshot().events.length, 1);
});

test('sampling gaps reset pending duration', () => {
  const e = createAlertEngine();

  e.evaluate({ ...baseline, p95Ms: 80 }, 0);
  e.evaluate({ ...baseline, p95Ms: 80 }, 300000);

  assert.equal(state(e, 'slow-queries').status, 'pending');
});

test('exact threshold does not fire', () => {
  const e = createAlertEngine();

  e.evaluate({ ...baseline, diskUsagePercent: 85 }, 0);

  assert.equal(state(e, 'disk-usage').status, 'normal');
});

test('event history is bounded', () => {
  const e = createAlertEngine({ maxEvents: 2 });

  e.evaluate({ ...baseline, diskUsagePercent: 95 }, 0);
  e.evaluate(baseline, 5000);
  e.evaluate({ ...baseline, diskUsagePercent: 95 }, 10000);

  assert.equal(e.snapshot().events.length, 2);
});

test('reset clears alert state and history', () => {
  const e = createAlertEngine();

  e.evaluate({ ...baseline, diskUsagePercent: 95 }, 0);
  e.reset();

  assert.equal(e.snapshot().activeCount, 0);
  assert.equal(e.snapshot().events.length, 0);
  assert.equal(e.snapshot().evaluatedAt, null);
});
