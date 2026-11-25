const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 12;

function validatePassword(password) {
  if (typeof password !== 'string') {
    throw new Error('Password must be a string');
  }

  if (password.length < 8) {
    throw new Error('Password must be at least 8 characters');
  }

  if (Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('Password must not exceed 72 bytes');
  }
}

async function hashPassword(password) {
  validatePassword(password);
  return bcrypt.hash(password, SALT_ROUNDS);
}

async function comparePassword(password, hashedPassword) {
  if (
    typeof password !== 'string' ||
    typeof hashedPassword !== 'string' ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    return false;
  }

  return bcrypt.compare(password, hashedPassword);
}

module.exports = {
  validatePassword,
  hashPassword,
  comparePassword
};