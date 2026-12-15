import DatabaseAlerts from './DatabaseAlerts';
import './database-health.css';

function format(value, digits = 2, suffix = '') {
  if (value === null || value === undefined ||
      !Number.isFinite(Number(value))) {
    return 'N/A';
  }

  return Number(value).toLocaleString('en-US', {
    maximumFractionDigits: digits
  }) + suffix;
}

function Sparkline({ history, metric }) {
  const points = history
    .map(item => ({
      time: Date.parse(item.timestamp),
      value: item[metric]
    }))
    .filter(item =>
      Number.isFinite(item.time)
    );

  const valid = points.filter(item =>
    typeof item.value === 'number' &&
    Number.isFinite(item.value)
  );

  if (valid.length < 2) {
    return (
      <div className="db-chart-empty">
        Collecting samples...
      </div>
    );
  }

  const width = 240;
  const height = 64;
  const padding = 5;

  const end = points.at(-1).time;
  const start = end - 3600000;

  const max = Math.max(
    ...valid.map(item => item.value),
    0.001
  );

  const x = time =>
    padding + Math.max(0,
      (time - start) / 3600000
    ) * (width - padding * 2);

  const y = value =>
    height - padding -
    (value / max) * (height - padding * 2);

  let path = '';
  let previous = null;

  for (const point of points) {
    if (
      typeof point.value !== 'number' ||
      !Number.isFinite(point.value)
    ) {
      previous = null;
      continue;
    }

    const connected = previous &&
      point.time - previous.time <= 20000;

    path += `${connected ? 'L' : 'M'}`
      + `${x(point.time)},${y(point.value)} `;

    previous = point;
  }

  return (
    <div className="db-chart">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${metric}, last 60 minutes`}
      >
        <line
          x1="5" y1="59"
          x2="235" y2="59"
          stroke="currentColor"
          opacity=".15"
        />
        <path
          d={path}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <div className="db-chart-axis">
        <span>-60 min</span>
        <span>Now</span>
      </div>
    </div>
  );
}

function MetricCard({
  label, value, note, history, metric
}) {
  return (
    <article className="db-metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>

      {metric && (
        <Sparkline
          history={history}
          metric={metric}
        />
      )}
    </article>
  );
}

export default function DatabaseHealth({
  operations, apiError
}) {
  if (!operations) return null;

  const latest = operations.latest;
  const interval = latest?.interval || {};
  const saturation = latest?.saturation || {};
  const history = operations.history || [];

  const unavailable = apiError ||
    operations.stale ||
    operations.status !== 'healthy';

  const show = (value, digits, suffix) =>
    unavailable
      ? 'N/A'
      : format(value, digits, suffix);

  return (
    <section className="db-health">
      <header className="db-health-header">
        <div>
          <h2>Database Health</h2>
          <p>
            MySQL Performance Schema and InnoDB metrics
          </p>
        </div>

        <span className={
          `db-health-status ${
            unavailable ? 'warning' : 'healthy'
          }`
        }>
          {apiError ? 'API unavailable' :
            operations.status.replaceAll('_', ' ')}
        </span>
      </header>

      {unavailable && (
        <div className="db-health-warning" role="status">
          Current database metrics are unavailable.
          Historical values may be stale.
        </div>
      )}

      <div className="db-health-meta">
        <span>
          Samples: {operations.sampleCount}
        </span>
        <span>History: 60 minutes</span>
        <span>
          Last collection: {
            operations.lastSuccessAt
              ? new Date(
                  operations.lastSuccessAt
                ).toLocaleTimeString()
              : 'Not yet collected'
          }
        </span>
      </div>

      <h3>Service Health</h3>

      <div className="db-health-grid">
        <MetricCard
          label="Transactions / sec"
          value={show(interval.transactionsPerSecond, 3)}
          note="Server-wide instrumented transactions"
          history={history}
          metric="transactionsPerSecond"
        />

        <MetricCard
          label="Query p95"
          value={show(interval.p95Ms, 3, ' ms')}
          note="Approximate interval histogram percentile"
          history={history}
          metric="p95Ms"
        />

        <MetricCard
          label="Queries / sec"
          value={show(interval.queriesPerSecond, 3)}
          note="Includes monitoring queries"
          history={history}
          metric="queriesPerSecond"
        />

        <MetricCard
          label="Slow queries / sec"
          value={show(interval.slowQueriesPerSecond, 3)}
          note="MySQL slow query counter delta"
          history={history}
          metric="slowQueriesPerSecond"
        />

        <MetricCard
          label="Failed connections / sec"
          value={show(
            interval.abortedConnectionsPerSecond, 3
          )}
          note="Aborted connection attempts"
          history={history}
          metric="abortedConnectionsPerSecond"
        />

        <MetricCard
          label="Lock waits / sec"
          value={show(interval.lockWaitsPerSecond, 3)}
          note="InnoDB row lock wait counter delta"
          history={history}
          metric="lockWaitsPerSecond"
        />
      </div>

      <h3>Database Saturation</h3>

      <div className="db-health-grid">
        <MetricCard
          label="Active connections"
          value={
            unavailable ? 'N/A' :
            `${format(saturation.threadsConnected, 0)} / ${
              format(latest?.server.maxConnections, 0)
            }`
          }
          note="Connected threads / maximum"
          history={history}
          metric="threadsConnected"
        />

        <MetricCard
          label="Running threads"
          value={show(saturation.threadsRunning, 0)}
          note="Current MySQL running threads"
          history={history}
          metric="threadsRunning"
        />

        <MetricCard
          label="Buffer pool hit ratio"
          value={show(
            saturation.bufferPoolHitRatio, 4, '%'
          )}
          note="Cumulative since counter reset"
          history={history}
          metric="bufferPoolHitRatio"
        />
      </div>


<h3>Infrastructure & Replication</h3>

      <div className="db-health-grid">

        <MetricCard
          label="CPU utilization"
          value={show(saturation.cpuUtilizationPercent, 2, '%')}
          note="WSL-wide CPU utilization"
          history={history}
          metric="cpuUtilizationPercent"
        />

        <MetricCard
          label="Disk usage"
          value={show(saturation.diskUsagePercent, 2, '%')}
          note="MySQL data filesystem"
          history={history}
          metric="diskUsagePercent"
        />

        <MetricCard
          label="Available disk"
          value={show(saturation.diskAvailableGiB, 2, ' GiB')}
          note="Available filesystem space"
          history={history}
          metric="diskAvailableGiB"
        />

        <MetricCard
          label="Connection usage"
          value={show(saturation.connectionUsagePercent, 2, '%')}
          note="Connections / maximum"
          history={history}
          metric="connectionUsagePercent"
        />

        <MetricCard
          label="Replica lag"
          value={show(saturation.replicaLagSeconds, 2, ' s')}
          note="Seconds behind source"
          history={history}
          metric="replicaLagSeconds"
        />

        <MetricCard
          label="Replication health"
          value={
            unavailable ? 'N/A' :
            saturation.replicaStatus || 'Unknown'
          }
          note="Replica identity, protection and replication threads"
          history={history}
        />
      </div>

      <DatabaseAlerts
        alerting={operations?.alerting}
        unavailable={unavailable}
      />

      <h3>Transaction Diagnostics</h3>

      <div className="db-health-grid">
        <MetricCard
          label="Open transactions"
          value={show(saturation.openTransactions, 0)}
          note="Current InnoDB transactions"
          history={history}
          metric="openTransactions"
        />

        <MetricCard
          label="Longest transaction"
          value={show(
            saturation.longestTransactionSeconds, 0, ' s'
          )}
          note="Age of oldest open transaction"
          history={history}
          metric="longestTransactionSeconds"
        />

        <MetricCard
          label="Active lock waits"
          value={show(saturation.activeLockWaits, 0)}
          note="Current lock wait relationships"
          history={history}
          metric="activeLockWaits"
        />
      </div>

      <div className="db-query-panel">
        <h3>Top 10 Queries</h3>
        <p>
          Historical digests ranked by total execution time.
        </p>

        <div className="db-query-scroll">
          <table>
            <thead>
              <tr>
                <th>Digest</th>
                <th>Executions</th>
                <th>Total (s)</th>
                <th>Average (ms)</th>
                <th>Historical p95 (ms)</th>
                <th>Rows examined / call</th>
              </tr>
            </thead>

            <tbody>
              {(latest?.topQueries || []).map(query => (
                <tr key={query.digest}>
                  <td title={query.digest}>
                    <code>
                      {query.digest.slice(0, 12)}
                    </code>
                  </td>
                  <td>{format(query.executions, 0)}</td>
                  <td>{format(query.totalSeconds, 3)}</td>
                  <td>{format(query.averageMs, 3)}</td>
                  <td>
                    {format(query.historicalP95Ms, 3)}
                  </td>
                  <td>
                    {format(
                      query.executions > 0
                        ? query.rowsExamined /
                          query.executions
                        : null,
                      1
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!latest?.topQueries?.length && (
          <p>No query digests collected yet.</p>
        )}
      </div>

      <footer className="db-health-footer">
        Server-wide metrics include monitoring overhead.
        History resets when the backend restarts.
        CPU and disk metrics describe the local WSL environment.
      </footer>
    </section>
  );
}
