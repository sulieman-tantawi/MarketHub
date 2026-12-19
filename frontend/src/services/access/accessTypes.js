
export const ALLOWED_PERMISSIONS = Object.freeze([
  'products:read',
  'products:write',
  'orders:read',
  'orders:fulfill',
  'analytics:read',
]);

export const PERMISSION_LABELS = Object.freeze({
  'products:read': 'View products',
  'products:write': 'Manage products',
  'orders:read': 'View orders',
  'orders:fulfill': 'Fulfill orders',
  'analytics:read': 'View analytics',
});

export const MERCHANT_STATUS = Object.freeze({
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
});

export class AccessError extends Error {
  constructor(code, message, status = 0) {
    super(message);
    this.name = 'AccessError';
    this.code = code;
    this.status = status;
  }
}

/** Convert API and validation errors into safe UI messages. */
export function getErrorMessage(error) {
  if (error instanceof AccessError) {
    return error.message;
  }

  if (error && typeof error.message === 'string' && error.message.trim()) {
    return error.message;
  }

  return 'Something went wrong. Please try again.';
}
