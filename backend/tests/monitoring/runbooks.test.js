const test = require('node:test');
const assert = require('node:assert/strict');

const {
  createAlertEngine
} = require(
  '../../src/features/monitoring/alert-engine'
);

const rules = require(
  '../../src/features/monitoring/alert-rules'
);

const runbooks = require(
  '../../src/features/monitoring/alert-runbooks'
);

test('every rule has a complete runbook', () => {
  assert.equal(
    Object.keys(runbooks).length,
    rules.length
  );

  for (const rule of rules) {
    const book = runbooks[rule.id];

    assert.ok(book.condition);
    assert.equal(book.checks.length, 3);
    assert.ok(book.action);
    assert.ok(book.recovery);
  }
});

test('runbooks are included in alert snapshots', () => {
  const engine = createAlertEngine();

  engine.evaluate({}, 0);

  for (const alert of engine.snapshot().alerts) {
    assert.ok(alert.runbook);
  }
});

test('simultaneous alerts emit every event', () => {
  const emitted = [];

  const engine = createAlertEngine({
    onEvent: event => emitted.push(event)
  });

  engine.evaluate({
    diskUsagePercent: 95,
    longestTransactionSeconds: 90
  }, 0);

  assert.equal(emitted.length, 2);

  assert.deepEqual(
    emitted.map(e => e.ruleId).sort(),
    ['disk-usage', 'long-transaction']
  );

  engine.evaluate({
    diskUsagePercent: 5,
    longestTransactionSeconds: 0
  }, 5000);

  assert.equal(emitted.length, 4);

  assert.equal(
    emitted.filter(e => e.type === 'resolved').length,
    2
  );
});
