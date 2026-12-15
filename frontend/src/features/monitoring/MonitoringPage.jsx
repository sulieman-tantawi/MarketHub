import { useEffect, useState } from 'react';
import './monitoring.css';
import DatabaseHealth from './DatabaseHealth';

const API_URL =
  `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/monitoring/dashboard`;

function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  return [
    days ? `${days}d` : '',
    `${hours}h`,
    `${minutes}m`,
    `${secs}s`
  ].filter(Boolean).join(' ');
}

function StatCard({ label, value, note, tone = '' }) {
  return (
    <article className="monitoring-stat">
      <span>{label}</span>
      <strong className={tone}>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

export default function MonitoringPage() {
  const [credentials, setCredentials] = useState(null);
  const [accessPassword, setAccessPassword] = useState('');

  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!credentials) return;

    const controller = new AbortController();
    let timer;

    async function load() {
      try {
        const response = await fetch(API_URL, {
          signal: controller.signal,
          cache: 'no-store',
          headers: {
            Authorization: `Basic ${credentials}`
          }
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || 'Monitoring request failed'
          );
        }

        if (!controller.signal.aborted) {
          setData(result.data);
          setError('');
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);

          if (autoRefresh) {
            timer = setTimeout(load, 5000);
          }
        }
      }
    }

    load();

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [autoRefresh, refreshKey, credentials]);


  if (!credentials) {
    return (
      <main className="monitoring-page">
        <div className="monitoring-container">
          <section className="monitoring-panel">
            <h1>Operations Access</h1>
            <p>Authorized monitoring access only.</p>

            <form onSubmit={event => {
              event.preventDefault();
              setCredentials(
                btoa(`operations:${accessPassword}`)
              );
              setAccessPassword('');
              setLoading(true);
            }}>
              <input
                type="password"
                placeholder="Operations password"
                value={accessPassword}
                onChange={event =>
                  setAccessPassword(event.target.value)
                }
                required
              />
              <button type="submit">Sign In</button>
            </form>
          </section>
        </div>
      </main>
    );
  }

  const system = data?.system;
  const database = data?.database;
  const metrics = data?.metrics;

  const distribution = metrics ? [
    {
      label: 'Successful',
      count: metrics.successfulRequests,
      color: 'var(--success)'
    },
    {
      label: 'Redirects',
      count: metrics.redirects,
      color: 'var(--primary)'
    },
    {
      label: 'Client Errors',
      count: metrics.clientErrors,
      color: 'var(--warning)'
    },
    {
      label: 'Server Errors',
      count: metrics.serverErrors,
      color: 'var(--danger)'
    }
  ] : [];

  return (
    <main className="monitoring-page">
      <div className="monitoring-container">

        <header className="monitoring-header">
          <div>
            <span className="monitoring-eyebrow">
              MARKETHUB / SYSTEM
            </span>

            <h1>System Monitoring</h1>

            <p>
              Monitor system health and API performance.
            </p>
          </div>

          <span className={
            `monitoring-badge ${
              error ? 'danger' :
              !system ? 'warning' :
              system.status === 'operational'
                ? 'success' : 'warning'
            }`
          }>
            {error ? 'Unavailable' :
              system?.status || 'Checking'}
          </span>
        </header>

        <section className="monitoring-toolbar">
          <button onClick={() => {
            setCredentials(null);
            setData(null);
            setError('');
          }}>
            Sign Out
          </button>

          <label>
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={e => setAutoRefresh(e.target.checked)}
            />
            Auto-refresh every 5 seconds
          </label>

          <button onClick={() => setRefreshKey(k => k + 1)}>
            Refresh Now
          </button>
        </section>

        {error && (
          <div className="monitoring-error" role="alert">
            Unable to refresh monitoring: {error}.
            {data && ' Showing last available data.'}
          </div>
        )}

        {loading && !data && (
          <p>Loading system metrics...</p>
        )}

        {data && (
          <>
            <section className="monitoring-stats">

              <StatCard
                label="API Server"
                value={error ? 'Unknown' : 'Online'}
                note="Express backend"
                tone={error ? 'warning' : 'success'}
              />

              <StatCard
                label="Database"
                value={error ? 'Unknown' :
                  database.status === 'connected'
                    ? 'Connected' : 'Disconnected'}
                note={database.responseTime !== null
                  ? `${database.responseTime} ms at last check`
                  : 'Connection unavailable'}
                tone={error ? 'warning' :
                  database.status === 'connected'
                    ? 'success' : 'danger'}
              />

              <StatCard
                label="Server Uptime"
                value={formatUptime(system.uptime)}
                note="Since last restart"
              />

              <StatCard
                label="Total Requests"
                value={metrics.totalRequests.toLocaleString()}
                note="Completed monitored requests"
              />

              <StatCard
                label="Average Response Time"
                value={`${metrics.averageResponseTime} ms`}
                note={`Maximum: ${metrics.maxResponseTime} ms`}
              />

              <StatCard
                label="Error Rate"
                value={`${metrics.errorRate}%`}
                note="Client and server errors"
                tone={metrics.errorRate > 0
                  ? 'warning' : 'success'}
              />

              <StatCard
                label="Memory Usage"
                value={`${system.memoryUsageMB} MB`}
                note="Node.js resident memory"
              />

              <StatCard
                label="Server Errors"
                value={metrics.serverErrors}
                note="HTTP 5xx responses"
                tone={metrics.serverErrors > 0
                  ? 'danger' : 'success'}
              />

            </section>

            <section className="monitoring-panel">
              <h2>Request Statistics</h2>
              <p>Distribution by HTTP response status.</p>

              {distribution.map(item => {
                const percent = metrics.totalRequests
                  ? item.count / metrics.totalRequests * 100
                  : 0;

                return (
                  <div className="monitoring-distribution"
                    key={item.label}>
                    <div>
                      <span>{item.label}</span>
                      <strong>
                        {item.count} ({percent.toFixed(1)}%)
                      </strong>
                    </div>

                    <div className="monitoring-bar">
                      <div style={{
                        width: `${percent}%`,
                        background: item.color
                      }} />
                    </div>
                  </div>
                );
              })}
            </section>

            <section className="monitoring-panel">
              <h2>Recent API Requests</h2>
              <p>Last 50 completed monitored requests.</p>

              <div className="monitoring-table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Method</th>
                      <th>Endpoint</th>
                      <th>Status</th>
                      <th>Response Time</th>
                      <th>Timestamp</th>
                    </tr>
                  </thead>

                  <tbody>
                    {metrics.recentRequests.map((request, i) => (
                      <tr key={`${request.timestamp}-${i}`}>
                        <td>
                          <strong className="monitoring-method">
                            {request.method}
                          </strong>
                        </td>

                        <td>{request.endpoint}</td>

                        <td>
                          <span className={
                            `monitoring-badge ${
                              request.status >= 500 ? 'danger' :
                              request.status >= 400 ? 'warning' :
                              'success'
                            }`
                          }>
                            {request.status}
                          </span>
                        </td>

                        <td>{request.responseTime} ms</td>

                        <td>
                          {new Date(
                            request.timestamp
                          ).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {!metrics.recentRequests.length && (
                <p className="monitoring-empty">
                  No requests recorded yet.
                </p>
              )}
            </section>

            <DatabaseHealth
              operations={data.databaseOperations}
              apiError={Boolean(error)}
            />

            <footer className="monitoring-footer">
              Last updated: {
                new Date(system.timestamp).toLocaleString()
              }
              {' · '}
              Metrics reset when the server restarts.
            </footer>
          </>
        )}

      </div>
    </main>
  );
}
