const metrics = {
  totalRequests: 0,
  successfulRequests: 0,
  redirects: 0,
  clientErrors: 0,
  serverErrors: 0,
  totalResponseTime: 0,
  maxResponseTime: 0,
  recentRequests: []
};

function monitoringMiddleware(req, res, next) {
  if (
    req.path === '/api/monitoring' ||
    req.path.startsWith('/api/monitoring/')
  ) {
    return next();
  }

  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const duration =
      Number(process.hrtime.bigint() - start) / 1e6;

    const status = res.statusCode;

    metrics.totalRequests++;
    metrics.totalResponseTime += duration;

    metrics.maxResponseTime = Math.max(
      metrics.maxResponseTime,
      duration
    );

    if (status >= 500) metrics.serverErrors++;
    else if (status >= 400) metrics.clientErrors++;
    else if (status >= 300) metrics.redirects++;
    else metrics.successfulRequests++;

    metrics.recentRequests.unshift({
      method: req.method,
      endpoint: req.route
        ? `${req.baseUrl || ''}${req.route.path}`
        : 'Unmatched request',
      status,
      responseTime: Number(duration.toFixed(2)),
      timestamp: new Date().toISOString()
    });

    if (metrics.recentRequests.length > 50) {
      metrics.recentRequests.pop();
    }
  });

  next();
}

function getMetrics() {
  const total = metrics.totalRequests;

  return {
    totalRequests: total,
    successfulRequests: metrics.successfulRequests,
    redirects: metrics.redirects,
    clientErrors: metrics.clientErrors,
    serverErrors: metrics.serverErrors,

    averageResponseTime: total
      ? Number((metrics.totalResponseTime / total).toFixed(2))
      : 0,

    maxResponseTime:
      Number(metrics.maxResponseTime.toFixed(2)),

    errorRate: total
      ? Number((
          (metrics.clientErrors + metrics.serverErrors)
          / total * 100
        ).toFixed(2))
      : 0,

    recentRequests: [...metrics.recentRequests]
  };
}

module.exports = {
  monitoringMiddleware,
  getMetrics
};
