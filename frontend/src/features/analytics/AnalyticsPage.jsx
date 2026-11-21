import { useEffect, useMemo, useState } from 'react';
import './analytics.css';

const API = 'http://localhost:5000/api/analytics/dashboard';
const TENANT_ID = 1;
const STORE_ID = 1;

const initialStart = '2026-08-01';
const initialEnd = '2026-08-31';

const statusColors = {
  pending: '#f59e0b',
  paid: '#2563eb',
  fulfilled: '#7c3aed',
  shipped: '#0891b2',
  delivered: '#16a34a',
  cancelled: '#ef4444',
  refunded: '#64748b'
};

function formatNumber(value) {
  return Number(value || 0).toLocaleString('en-US');
}

function formatMoney(value, currency = 'ILS') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2
  }).format(Number(value || 0));
}

function SalesChart({ trend, currency }) {
  const values = trend.map(item => Number(item.revenue || 0));
  const maximum = Math.max(...values, 1);

  const points = trend.map((item, index) => {
    const x = trend.length === 1
      ? 450
      : 45 + (index / (trend.length - 1)) * 810;

    const y = 240 - (Number(item.revenue || 0) / maximum) * 190;

    return { x, y, ...item };
  });

  const line = points.map(p => `${p.x},${p.y}`).join(' ');
  const area = points.length
    ? `45,240 ${line} ${points[points.length - 1].x},240`
    : '';

  return (
    <div className="analytics-chart">
      {points.length === 0 ? (
        <div className="analytics-empty">No sales data for this period.</div>
      ) : (
        <>
          <svg viewBox="0 0 900 280" role="img" aria-label="Daily revenue chart">
            {[50, 97.5, 145, 192.5, 240].map(y => (
              <line
                key={y}
                x1="45"
                x2="855"
                y1={y}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray="5 5"
              />
            ))}

            <polygon points={area} fill="#dbeafe" opacity=".7" />

            <polyline
              points={line}
              fill="none"
              stroke="#2563eb"
              strokeWidth="3"
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {points.map((point, index) => (
              <circle
                key={index}
                cx={point.x}
                cy={point.y}
                r="4"
                fill="#2563eb"
              >
                <title>
                  {`${point.date}: ${formatMoney(point.revenue, currency)}`}
                </title>
              </circle>
            ))}

            <text x="45" y="267" fill="#64748b" fontSize="13">
              {trend[0]?.date}
            </text>
            <text x="855" y="267" textAnchor="end" fill="#64748b" fontSize="13">
              {trend[trend.length - 1]?.date}
            </text>
          </svg>
          <div className="analytics-chart-note">
            Peak daily revenue: {formatMoney(maximum, currency)}
          </div>
        </>
      )}
    </div>
  );
}

export default function AnalyticsPage() {
  const [startDate, setStartDate] = useState(initialStart);
  const [endDate, setEndDate] = useState(initialEnd);
  const [applied, setApplied] = useState({
    startDate: initialStart,
    endDate: initialEnd
  });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadDashboard() {
      setLoading(true);
      setError('');

      try {
        const params = new URLSearchParams({
          tenantId: String(TENANT_ID),
          storeId: String(STORE_ID),
          startDate: applied.startDate,
          endDate: applied.endDate
        });

        const response = await fetch(`${API}?${params}`, {
          signal: controller.signal
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Failed to load analytics');
        }

        setData(result.data);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message);
          setData(null);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadDashboard();

    return () => controller.abort();
  }, [applied]);

  const overview = data?.overview || {};
  const currency = data?.currency || 'ILS';
  const trend = data?.trend || [];
  const topProducts = data?.topProducts || [];
  const statuses = data?.statuses || [];

  const maximumUnits = useMemo(
    () => Math.max(...topProducts.map(p => Number(p.unitsSold)), 1),
    [topProducts]
  );

  function applyFilters(event) {
    event.preventDefault();

    if (startDate > endDate) {
      setError('Start date cannot be after end date.');
      return;
    }

    setApplied({ startDate, endDate });
  }

  return (
    <main className="analytics-page">
      <div className="analytics-container">
        <header className="analytics-header">
          <div>
            <span className="analytics-eyebrow">MARKETHUB / REPORTING</span>
            <h1>Sales Analytics</h1>
            <p>Track revenue, orders, product performance and sales trends.</p>
          </div>
          <span className="analytics-store">Store #{STORE_ID}</span>
        </header>

        <form className="analytics-filters" onSubmit={applyFilters}>
          <label>
            Start Date
            <input
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              required
            />
          </label>
          <label>
            End Date
            <input
              type="date"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              required
            />
          </label>
          <button type="submit" disabled={loading}>
            {loading ? 'Loading...' : 'Apply Filters'}
          </button>
        </form>

        {error && <div className="analytics-error">{error}</div>}

        {loading && <div className="analytics-loading">Loading sales analytics...</div>}

        {!loading && data && (
          <>
            <section className="analytics-stats">
              <div className="analytics-stat">
                <span>Total Revenue</span>
                <strong>{formatMoney(overview.totalRevenue, currency)}</strong>
                <small>Revenue-eligible orders</small>
              </div>
              <div className="analytics-stat">
                <span>Total Orders</span>
                <strong>{formatNumber(overview.totalOrders)}</strong>
                <small>All order statuses</small>
              </div>
              <div className="analytics-stat">
                <span>Average Order Value</span>
                <strong>{formatMoney(overview.averageOrderValue, currency)}</strong>
                <small>Revenue-eligible orders only</small>
              </div>
              <div className="analytics-stat">
                <span>Revenue Orders</span>
                <strong>{formatNumber(overview.revenueOrders)}</strong>
                <small>Paid, fulfilled, shipped, delivered</small>
              </div>
            </section>

            <section className="analytics-panel">
              <div className="analytics-panel-heading">
                <div>
                  <h2>Revenue Trend</h2>
                  <p>Daily sales during the selected period</p>
                </div>
              </div>
              <SalesChart trend={trend} currency={currency} />
            </section>

            <div className="analytics-columns">
              <section className="analytics-panel">
                <div className="analytics-panel-heading">
                  <div>
                    <h2>Top Selling Products</h2>
                    <p>Ranked by units sold</p>
                  </div>
                </div>

                {topProducts.length === 0 ? (
                  <div className="analytics-empty">No products found.</div>
                ) : (
                  <div className="analytics-product-list">
                    {topProducts.map((product, index) => (
                      <div className="analytics-product" key={product.id}>
                        <div className="analytics-product-top">
                          <span>
                            <b>{index + 1}.</b> {product.title}
                            <small>{product.sku}</small>
                          </span>
                          <strong>{formatNumber(product.unitsSold)} units</strong>
                        </div>
                        <div className="analytics-bar">
                          <div
                            style={{
                              width: `${Number(product.unitsSold) / maximumUnits * 100}%`
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="analytics-panel">
                <div className="analytics-panel-heading">
                  <div>
                    <h2>Order Status Breakdown</h2>
                    <p>Distribution across all orders</p>
                  </div>
                </div>

                {statuses.length === 0 ? (
                  <div className="analytics-empty">No orders found.</div>
                ) : (
                  <div className="analytics-status-list">
                    {statuses.map(item => {
                      const percent = Number(overview.totalOrders)
                        ? Number(item.total) / Number(overview.totalOrders) * 100
                        : 0;

                      return (
                        <div className="analytics-status" key={item.status}>
                          <div className="analytics-status-top">
                            <span>
                              <i style={{
                                background: statusColors[item.status] || '#64748b'
                              }} />
                              {item.status}
                            </span>
                            <strong>{formatNumber(item.total)} ({percent.toFixed(1)}%)</strong>
                          </div>
                          <div className="analytics-bar">
                            <div style={{
                              width: `${percent}%`,
                              background: statusColors[item.status] || '#64748b'
                            }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>

            <footer className="analytics-footer">
              Reporting period: {data.period.startDate} to {data.period.endDate}
              {' · '}Revenue is based on order status, not captured payment totals.
            </footer>
          </>
        )}
      </div>
    </main>
  );
}
