const crypto = require('node:crypto');

function equal(a, b) {
  const left = crypto
    .createHash('sha256')
    .update(a)
    .digest();

  const right = crypto
    .createHash('sha256')
    .update(b)
    .digest();

  return crypto.timingSafeEqual(left, right);
}

function monitoringAccess(req, res, next) {
  res.set('Cache-Control', 'no-store');

  const user = process.env.MONITOR_ACCESS_USER;
  const password = process.env.MONITOR_ACCESS_PASSWORD;

  if (!user || !password) {
    return res.status(503).json({
      success: false,
      message: 'Monitoring access is not configured'
    });
  }

  const authorization = req.get('authorization') || '';

  const expected = 'Basic ' + Buffer
    .from(`${user}:${password}`)
    .toString('base64');

  if (!equal(authorization, expected)) {
    res.set(
      'WWW-Authenticate',
      'Basic realm="MarketHub Operations"'
    );

    return res.status(401).json({
      success: false,
      message: 'Monitoring authorization required'
    });
  }

  next();
}

module.exports = monitoringAccess;
