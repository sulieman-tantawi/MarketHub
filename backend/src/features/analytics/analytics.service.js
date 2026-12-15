const repository = require('./analytics.repository');
const pool = require('../../config/database');

function badRequest(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function validateId(value, name) {
  const id = Number(value);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw badRequest(`Invalid ${name}`);
  }

  return id;
}

function parseDate(value, name) {
  if (typeof value !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw badRequest(`${name} must use YYYY-MM-DD`);
  }

  const date = new Date(`${value}T00:00:00Z`);

  if (!Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== value) {
    throw badRequest(`Invalid ${name}`);
  }

  return date;
}

function toSqlDate(date) {
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

async function getDashboard(query) {
  const tenantId = validateId(query.tenantId, 'tenantId');
  const storeId = validateId(query.storeId, 'storeId');

  const end = query.endDate
    ? parseDate(query.endDate, 'endDate')
    : new Date();

  const start = query.startDate
    ? parseDate(query.startDate, 'startDate')
    : new Date(Date.UTC(
        end.getUTCFullYear(),
        end.getUTCMonth(),
        end.getUTCDate() - 29
      ));

  if (start > end) {
    throw badRequest('startDate cannot be after endDate');
  }

  const endExclusive = new Date(Date.UTC(
    end.getUTCFullYear(),
    end.getUTCMonth(),
    end.getUTCDate() + 1
  ));

  if ((endExclusive - start) / 86400000 > 366) {
    throw badRequest('Date range cannot exceed 366 days');
  }

  const [stores] = await pool.query(
    'SELECT id, currency FROM stores WHERE id = ? AND tenant_id = ?',
    [storeId, tenantId]
  );

  if (!stores.length) {
    throw badRequest('Store not found for this tenant', 404);
  }

  const startSql = toSqlDate(start);
  const endSql = toSqlDate(endExclusive);

  const [overview, trend, topProducts, statuses, events] = await Promise.all([
    repository.getOverview(tenantId, storeId, startSql, endSql, stores[0].currency),
    repository.getSalesTrend(tenantId, storeId, startSql, endSql, stores[0].currency),
    repository.getTopProducts(tenantId, storeId, startSql, endSql, stores[0].currency),
    repository.getOrderStatuses(tenantId, storeId, startSql, endSql),
    process.env.PARTITIONED_EVENTS_ENABLED === 'true'
      ? repository.getEventStats(tenantId, storeId, startSql, endSql)
      : Promise.resolve(null)
  ]);

  return {
    period: {
      startDate: start.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10)
    },
    currency: stores[0].currency,
    overview,
    trend,
    topProducts,
    statuses,
    events
  };
}

module.exports = { getDashboard };
