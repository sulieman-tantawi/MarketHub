const { verifyToken } = require('../utils/token');

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (typeof authHeader !== 'string') {
    return res.status(401).json({
      message: 'Authentication required'
    });
  }

  const match = authHeader.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    return res.status(401).json({
      message: 'Invalid authorization format'
    });
  }

  const token = match[1];

  try {
    const decoded = verifyToken(token);

    if (
      typeof decoded.sub !== 'string' ||
      !decoded.sub.trim()
    ) {
      return res.status(401).json({
        message: 'Invalid user identity'
      });
    }

    req.user = {
      id: decoded.sub
    };

  } catch (error) {
    return res.status(401).json({
      message: 'Invalid or expired token'
    });
  }

  return next();
}

module.exports = {
  authenticate
};