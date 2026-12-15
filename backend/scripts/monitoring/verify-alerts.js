const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {
  createAlertEngine
} = require('../../src/features/monitoring/alert-engine');

const {
  createAlertJournal
} = require('../../src/features/monitoring/alert-journal');

const rules = require(
  '../../src/features/monitoring/alert-rules'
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

const scenarios = [
  {
    id: 'slow-queries',
    fault: { p95Ms: 85 }
  },
  {
    id: 'long-transaction',
    fault: { longestTransactionSeconds: 90 }
  },
  {
    id: 'disk-usage',
    fault: { diskUsagePercent: 92 }
  },
  {
    id: 'replica-lag',
    fault: {
      replicaLagSeconds: 45,
      replicaStatus: 'lagging'
    }
  },
  {
    id: 'replica-failure',
    fault: { replicaStatus: 'degraded' }
  },
  {
    id: 'high-connections',
    fault: { connectionUsagePercent: 95 }
  },
  {
    id: 'collector-failure',
    fault: { collectorUnavailable: true }
  }
];

const directory = fs.mkdtempSync(
  path.join(os.tmpdir(), 'markethub-alert-verification-')
);

const journal = createAlertJournal(directory);

const results = [];
const start = Date.now();

function getState(engine, id) {
  return engine.snapshot().alerts.find(
    alert => alert.id === id
  );
}

try {
  assert.equal(scenarios.length, rules.length);

  console.log('MODE: ISOLATED SIMULATION');
  console.log('DATABASE CONNECTIONS: NONE');
  console.log('CLOCK: SIMULATED');
  console.log('');

  for (const scenario of scenarios) {
    const rule = rules.find(
      item => item.id === scenario.id
    );

    assert.ok(rule);

    const emitted = [];

    const engine = createAlertEngine({
      onEvent: event => {
        emitted.push(event);
        journal.append(event);
      }
    });

    let now = start;

    console.log(`===== ${scenario.id} =====`);

    engine.evaluate(baseline, now);

    assert.equal(
      getState(engine, scenario.id).status,
      'normal'
    );

    console.log('PASS: Initial NORMAL state');

    now += 5000;

    const faultStart = now;

    const fault = {
      ...baseline,
      ...scenario.fault
    };

    engine.evaluate(fault, now);

    if (rule.durationMs > 0) {
      assert.equal(
        getState(engine, scenario.id).status,
        'pending'
      );

      console.log('PASS: PENDING state');

      while (now - faultStart < rule.durationMs) {
        now += 5000;
        engine.evaluate(fault, now);

        if (now - faultStart < rule.durationMs) {
          assert.equal(
            getState(engine, scenario.id).status,
            'pending'
          );
        }
      }
    }

    assert.equal(
      getState(engine, scenario.id).status,
      'firing'
    );

    assert.equal(
      now - faultStart,
      rule.durationMs
    );

    assert.equal(engine.snapshot().activeCount, 1);

    console.log(
      `PASS: FIRING after ${rule.durationMs / 1000}s`
    );

    for (let i = 0; i < 5; i++) {
      now += 5000;
      engine.evaluate(fault, now);
    }

    assert.equal(emitted.length, 1);

    console.log('PASS: No duplicate firing events');

    now += 5000;
    engine.evaluate(baseline, now);

    assert.equal(
      getState(engine, scenario.id).status,
      'normal'
    );

    assert.equal(engine.snapshot().activeCount, 0);

    assert.deepEqual(
      emitted.map(event => event.type),
      ['firing', 'resolved']
    );

    assert.ok(
      getState(engine, scenario.id).runbook
    );

    console.log('PASS: RESOLVED event');
    console.log('PASS: Runbook available');
    console.log('');

    results.push({
      rule: scenario.id,
      durationSeconds: rule.durationMs / 1000,
      firingEvents: 1,
      resolvedEvents: 1,
      result: 'PASS'
    });
  }

  const events = fs.readdirSync(directory)
    .filter(name => name.endsWith('.jsonl'))
    .flatMap(name =>
      fs.readFileSync(
        path.join(directory, name),
        'utf8'
      ).trim().split('\n').map(JSON.parse)
    );

  assert.equal(events.length, 14);

  assert.equal(
    events.filter(e => e.type === 'firing').length,
    7
  );

  assert.equal(
    events.filter(e => e.type === 'resolved').length,
    7
  );

  for (const scenario of scenarios) {
    assert.deepEqual(
      events
        .filter(e => e.ruleId === scenario.id)
        .map(e => e.type),
      ['firing', 'resolved']
    );
  }

  console.table(results);

  console.log('PASS: All 14 events persisted');
  console.log('PASS: 7 firing events');
  console.log('PASS: 7 resolved events');
  console.log('PASS: All seven alert scenarios');

  if (process.env.ALERT_TEST_EVIDENCE_DIR) {
    const destination =
      process.env.ALERT_TEST_EVIDENCE_DIR;

    fs.writeFileSync(
      path.join(destination, 'alert-simulation-events.json'),
      JSON.stringify({
        mode: 'isolated-simulation',
        simulatedClock: true,
        results,
        events
      }, null, 2),
      { mode: 0o600 }
    );
  }

  console.log('===== ALL ALERT SCENARIOS PASSED =====');

} finally {
  fs.rmSync(directory, {
    recursive: true,
    force: true
  });
}
