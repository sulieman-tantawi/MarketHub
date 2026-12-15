const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {
  createAlertJournal
} = require(
  '../../src/features/monitoring/alert-journal'
);

const {
  createAlertEngine
} = require(
  '../../src/features/monitoring/alert-engine'
);

function fixture(t) {
  const dir = fs.mkdtempSync(
    path.join(os.tmpdir(), 'markethub-alerts-')
  );

  t.after(() => {
    fs.rmSync(dir, {
      recursive: true,
      force: true
    });
  });

  return dir;
}

test('alert events survive journal recreation', t => {
  const dir = fixture(t);
  const now = Date.parse('2026-12-15T00:00:00Z');

  const journal = createAlertJournal(dir);

  const engine = createAlertEngine({
    onEvent: event => journal.append(event)
  });

  engine.evaluate({
    diskUsagePercent: 95,
    longestTransactionSeconds: 90
  }, now);

  const reopened = createAlertJournal(dir);

  reopened.append({
    ruleId: 'test-recovery',
    type: 'resolved',
    timestamp: new Date(now + 5000).toISOString()
  });

  const events = fs.readFileSync(
    path.join(dir, 'alerts-2026-12-15.jsonl'),
    'utf8'
  ).trim().split('\n').map(JSON.parse);

  assert.equal(events.length, 3);

  assert.equal(
    events.filter(e => e.type === 'firing').length,
    2
  );
});

test('journal records firing and recovery', t => {
  const dir = fixture(t);
  const journal = createAlertJournal(dir);

  const engine = createAlertEngine({
    onEvent: event => journal.append(event)
  });

  const now = Date.parse('2026-12-15T00:00:00Z');

  engine.evaluate({ diskUsagePercent: 95 }, now);
  engine.evaluate({ diskUsagePercent: 5 }, now + 5000);

  const events = fs.readFileSync(
    path.join(dir, 'alerts-2026-12-15.jsonl'),
    'utf8'
  ).trim().split('\n').map(JSON.parse);

  assert.deepEqual(
    events.map(e => e.type),
    ['firing', 'resolved']
  );
});

test('retention removes only expired journal files', t => {
  const dir = fixture(t);
  const journal = createAlertJournal(dir);

  for (const file of [
    'alerts-2026-10-01.jsonl',
    'alerts-2026-12-14.jsonl',
    'important.txt'
  ]) {
    fs.writeFileSync(path.join(dir, file), 'test');
  }

  assert.equal(
    journal.prune(
      Date.parse('2026-12-15T00:00:00Z')
    ),
    1
  );

  assert.ok(fs.existsSync(
    path.join(dir, 'important.txt')
  ));

  assert.ok(fs.existsSync(
    path.join(dir, 'alerts-2026-12-14.jsonl')
  ));
});

test('journal rejects relative paths', () => {
  assert.throws(
    () => createAlertJournal('relative/path')
  );
});
