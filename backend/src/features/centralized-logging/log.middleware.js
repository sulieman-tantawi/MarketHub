const { randomUUID } = require('crypto');
const { performance } = require('perf_hooks');
const { writeLog } = require('./log.service');

function loggingMiddleware(req, res, next) {
  const start = performance.now();
  const requestId = randomUUID();

  req.requestId = requestId;

  res.setHeader('X-Request-ID', requestId);

  res.once('finish', () => {
    const duration = Number(
      (performance.now() - start).toFixed(2)
    );

    const status = res.statusCode;

    let level = 'INFO';

    if (status >= 500) {
      level = 'ERROR';
    } else if (status >= 400) {
      level = 'WARN';
    }

    const endpoint = req.route?.path
      ? req.baseUrl + req.route.path
      : 'unmatched';

    writeLog({
      level,
      request_id: requestId,
      method: req.method,
      endpoint,
      status_code: status,
      response_time_ms: duration,
      message: res.locals.logError ||
        `${req.method} ${endpoint} completed`
    });
  });

  next();
}

function errorLoggingMiddleware(err, req, res, next) {
  res.locals.logError = 'Request processing failed';

  next(err);
}

module.exports = {
  loggingMiddleware,
  errorLoggingMiddleware
};
