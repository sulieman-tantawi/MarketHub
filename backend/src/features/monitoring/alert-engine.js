const defaultRules = require('./alert-rules');
const runbooks = require('./alert-runbooks');

function createAlertEngine({
  rules = defaultRules,
  maxEvents = 500,
  maxGapMs = 20000,
  onEvent = () => {}
} = {}) {
  const states = new Map();
  const events = [];

  let lastEvaluation = null;

  function record(rule, type, now) {
    const event = {
      ruleId: rule.id,
      name: rule.name,
      severity: rule.severity,
      type,
      timestamp: new Date(now).toISOString()
    };

    events.push(event);

    try {
      onEvent({ ...event });
    } catch {
      console.error('[ALERT_EVENT_SINK_FAILED]');
    }

    if (events.length > maxEvents) {
      events.splice(0, events.length - maxEvents);
    }
  }

  function evaluate(metrics, now = Date.now()) {
    if (!Number.isFinite(now)) {
      throw new Error('Invalid evaluation time');
    }

    if (lastEvaluation !== null && now <= lastEvaluation) {
      return snapshot();
    }

    const gap = lastEvaluation !== null &&
      now - lastEvaluation > maxGapMs;

    lastEvaluation = now;

    for (const rule of rules) {
      const state = states.get(rule.id) || {
        id: rule.id,
        name: rule.name,
        severity: rule.severity,
        durationMs: rule.durationMs,
        status: 'normal',
        conditionSince: null,
        firingSince: null,
        dataAvailable: false
      };

      const condition = rule.evaluate(metrics);

      state.dataAvailable =
        condition === true || condition === false;

      if (!state.dataAvailable) {
        state.conditionSince = null;

        if (state.status !== 'firing') {
          state.status = 'unknown';
        }

      } else if (condition === false) {
        if (state.status === 'firing') {
          record(rule, 'resolved', now);
        }

        state.status = 'normal';
        state.conditionSince = null;
        state.firingSince = null;

      } else if (state.status !== 'firing') {
        if (state.conditionSince === null || gap) {
          state.conditionSince = now;
        }

        if (now - state.conditionSince >= rule.durationMs) {
          state.status = 'firing';
          state.firingSince = now;

          record(rule, 'firing', now);
        } else {
          state.status = 'pending';
        }
      }

      states.set(rule.id, state);
    }

    return snapshot();
  }

  function snapshot() {
    const alerts = Array.from(
      states.values(),
      state => ({
        ...state,
        runbook: runbooks[state.id] || null
      })
    );

    return {
      evaluatedAt: lastEvaluation === null
        ? null
        : new Date(lastEvaluation).toISOString(),

      activeCount: alerts.filter(
        a => a.status === 'firing'
      ).length,

      pendingCount: alerts.filter(
        a => a.status === 'pending'
      ).length,

      alerts,
      events: events.map(event => ({ ...event }))
    };
  }

  function reset() {
    states.clear();
    events.length = 0;
    lastEvaluation = null;
  }

  return { evaluate, snapshot, reset };
}

module.exports = { createAlertEngine };
