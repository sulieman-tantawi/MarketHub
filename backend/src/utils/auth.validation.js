const { validatePassword } = require('./password');

class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = 400;
  }
}

function validateBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ValidationError('Invalid request body');
  }
}

function validateEmail(email) {
  if (typeof email !== 'string') {
    throw new ValidationError('Email is required');
  }

  const normalizedEmail = email.trim().toLowerCase();

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (
    normalizedEmail.length > 254 ||
    !emailPattern.test(normalizedEmail)
  ) {
    throw new ValidationError('Invalid email address');
  }

  return normalizedEmail;
}

function validateRegister(body) {
  validateBody(body);

  const { fullName, email, password } = body;

  if (
    typeof fullName !== 'string' ||
    fullName.trim().length < 2 ||
    fullName.trim().length > 100
  ) {
    throw new ValidationError(
      'Full name must be between 2 and 100 characters'
    );
  }

  const normalizedEmail = validateEmail(email);

  try {
    validatePassword(password);
  } catch (error) {
    throw new ValidationError(error.message);
  }

  return {
    fullName: fullName.trim(),
    email: normalizedEmail,
    password
  };
}

function validateLogin(body) {
  validateBody(body);

  const { email, password } = body;

  const normalizedEmail = validateEmail(email);

  if (
    typeof password !== 'string' ||
    password.length === 0 ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    throw new ValidationError('Invalid password');
  }

  return {
    email: normalizedEmail,
    password
  };
}

module.exports = {
  ValidationError,
  validateRegister,
  validateLogin
};