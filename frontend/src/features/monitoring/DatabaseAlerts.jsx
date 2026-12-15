import './database-alerts.css';

function formatTime(value) {
  if (value == null) return '—';

  return new Date(value).toLocaleString();
}

export default function DatabaseAlerts({
  alerting,
  unavailable = false
}) {
  if (!alerting) return null;

  const alerts = alerting.alerts || [];

  const events = [...(alerting.events || [])]
    .reverse()
    .slice(0, 30);

  const unknownCount = alerts.filter(
    alert => !alert.dataAvailable
  ).length;

  return (
    <section className="database-alerts">
      <h2>Database Alerts</h2>

      <p className="db-alert-muted">
        Automatic background evaluation.
        No database changes are performed by alerts.
      </p>

      {unavailable && (
        <p className="db-alert-warning">
          Monitoring data may be stale.
          Alert states are last known values.
        </p>
      )}

      <div className="db-alert-summary">
        <div>
          <span>Active alerts</span>
          <strong>{alerting.activeCount}</strong>
        </div>

        <div>
          <span>Pending alerts</span>
          <strong>{alerting.pendingCount}</strong>
        </div>

        <div>
          <span>Unknown measurements</span>
          <strong>{unknownCount}</strong>
        </div>
      </div>

      <h3>Alert Rules</h3>

      <div className="db-alert-table-wrap">
        <table className="db-alert-table">
          <thead>
            <tr>
              <th>Rule</th>
              <th>Severity</th>
              <th>Duration</th>
              <th>Status</th>
              <th>Condition since</th>
            </tr>
          </thead>

          <tbody>
            {alerts.map(alert => (
              <tr key={alert.id}>
                <td>{alert.name}</td>
                <td>{alert.severity}</td>

                <td>
                  {alert.durationMs === 0
                    ? 'Immediate'
                    : `${alert.durationMs / 1000}s`}
                </td>

                <td>
                  <span className={
                    `db-alert-state ${alert.status}`
                  }>
                    {alert.status.toUpperCase()}
                  </span>

                  {!alert.dataAvailable && (
                    <small> — No current data</small>
                  )}
                </td>

                <td>
                  {formatTime(alert.conditionSince)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>Alert Runbooks</h3>

      {alerts.filter(alert => alert.runbook).map(alert => (
        <details
          key={alert.id}
          className="db-alert-runbook"
        >
          <summary>{alert.name}</summary>

          <p>
            <strong>Condition: </strong>
            {alert.runbook.condition}
          </p>

          <strong>First three checks</strong>

          <ol>
            {alert.runbook.checks.map(check => (
              <li key={check}>{check}</li>
            ))}
          </ol>

          <p>
            <strong>Recommended action: </strong>
            {alert.runbook.action}
          </p>

          <p>
            <strong>Recovery verification: </strong>
            {alert.runbook.recovery}
          </p>
        </details>
      ))}

      <h3>Alert History</h3>

      {events.length === 0 ? (
        <p className="db-alert-muted">
          No alert events recorded in this session.
        </p>
      ) : (
        <div className="db-alert-table-wrap">
          <table className="db-alert-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Alert</th>
                <th>Severity</th>
                <th>Event</th>
              </tr>
            </thead>

            <tbody>
              {events.map((event, index) => (
                <tr key={
                  `${event.ruleId}-${event.timestamp}-${index}`
                }>
                  <td>{formatTime(event.timestamp)}</td>
                  <td>{event.name}</td>
                  <td>{event.severity}</td>
                  <td>
                    <span className={
                      `db-alert-state ${event.type}`
                    }>
                      {event.type.toUpperCase()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="db-alert-muted">
        Last evaluation: {formatTime(alerting.evaluatedAt)}
        {' · '}
        Event history resets on backend restart.
      </p>
    </section>
  );
}
