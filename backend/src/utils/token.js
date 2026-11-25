const jwt = require('jsonwebtoken');

function getSecret() {
  const secret = process.env.JWT_SECRET;

  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('A strong JWT_SECRET is required');
  }

  return secret;
}

function generateToken(userId) {
  if (userId === undefined || userId === null) {
    throw new Error('User ID is required');
  }

  return jwt.sign(
    {},
    getSecret(),
    {
      subject: String(userId),
      algorithm: 'HS256',
      expiresIn: '1h',
      issuer: 'markethub',
      audience: 'markethub-api'
    }
  );
}

function verifyToken(token) {
  return jwt.verify(token, getSecret(), {
    algorithms: ['HS256'],
    issuer: 'markethub',
    audience: 'markethub-api'
  });
}

module.exports = {
  generateToken,
  verifyToken
};