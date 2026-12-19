
import {
  apiGet,
  apiPost,
  apiDelete,
} from '../api/httpClient.js';

import {
  ALLOWED_PERMISSIONS,
  AccessError,
} from './accessTypes.js';

const STORE_ACCESS_ENDPOINT = '/api/store-access';
const MERCHANT_ACCESS_ENDPOINT = '/api/merchant-access';

function normalizeId(value, field) {
  if (
    (typeof value !== 'string' && typeof value !== 'number') ||
    String(value).trim() === ''
  ) {
    throw new AccessError(
      'INVALID_REQUEST',
      `${field} is required.`,
      400
    );
  }

  if (typeof value === 'number' && !Number.isSafeInteger(value)) {
    throw new AccessError(
      'INVALID_REQUEST',
      `${field} must be a safe integer or a string.`,
      400
    );
  }

  return String(value).trim();
}

function normalizePermissions(permissions) {
  if (!Array.isArray(permissions) || permissions.length === 0) {
    throw new AccessError(
      'INVALID_REQUEST',
      'Select at least one permission.',
      400
    );
  }

  if (
    permissions.some(
      (permission) =>
        typeof permission !== 'string' ||
        !ALLOWED_PERMISSIONS.includes(permission)
    )
  ) {
    throw new AccessError(
      'INVALID_REQUEST',
      'One or more selected permissions are invalid.',
      400
    );
  }

  return [...new Set(permissions)];
}

function normalizeMerchant(merchant) {
  return {
    id: String(merchant.id),
    name: merchant.name ?? 'Unknown merchant',
    email: merchant.email ?? '',
    status: merchant.status ?? 'suspended',
  };
}

function normalizeStore(store) {
  return {
    id: String(store.id),
    name: store.name ?? 'Unknown store',
    slug: store.slug ?? '',
    status: store.status ?? 'inactive',
  };
}

function normalizePermissionsFromApi(permissions) {
  if (!Array.isArray(permissions)) return [];

  return [...new Set(
    permissions.filter(
      (permission) => ALLOWED_PERMISSIONS.includes(permission)
    )
  )].sort();
}

function normalizeStoreAccess(items) {
  if (!Array.isArray(items)) {
    throw new Error('The Store Access API returned an invalid response.');
  }

  return items.map((item) => ({
    store: normalizeStore(item.store),
    grants: (Array.isArray(item.grants) ? item.grants : []).map((grant) => ({
      merchant: normalizeMerchant(grant.merchant),
      permissions: normalizePermissionsFromApi(grant.permissions),
    })),
  }));
}

function normalizeMerchantAccess(items) {
  if (!Array.isArray(items)) {
    throw new Error('The Merchant Access API returned an invalid response.');
  }

  return items.map((item) => ({
    merchant: normalizeMerchant(item.merchant),
    grants: (Array.isArray(item.grants) ? item.grants : []).map((grant) => ({
      store: normalizeStore(grant.store),
      permissions: normalizePermissionsFromApi(grant.permissions),
    })),
  }));
}

/* ---------- Read ---------- */

export async function getStoreAccess({ storeId } = {}) {
  const params = storeId
    ? { storeId: normalizeId(storeId, 'storeId') }
    : undefined;

  const data = await apiGet(STORE_ACCESS_ENDPOINT, { params });

  return normalizeStoreAccess(data);
}

export async function getMerchantAccess({ merchantId } = {}) {
  const params = merchantId
    ? { merchantId: normalizeId(merchantId, 'merchantId') }
    : undefined;

  const data = await apiGet(MERCHANT_ACCESS_ENDPOINT, { params });

  return normalizeMerchantAccess(data);
}

/* ---------- Write ---------- */

export async function grantStoreAccess({
  merchantId,
  storeId,
  permissions,
} = {}) {
  const payload = {
    merchantId: normalizeId(merchantId, 'merchantId'),
    storeId: normalizeId(storeId, 'storeId'),
    permissions: normalizePermissions(permissions),
  };

  const data = await apiPost(STORE_ACCESS_ENDPOINT, payload);

  return {
    merchant: normalizeMerchant(data.merchant),
    store: normalizeStore(data.store),
    permissions: normalizePermissionsFromApi(data.permissions),
  };
}

export async function revokeStoreAccess({
  merchantId,
  storeId,
} = {}) {
  const merchant = normalizeId(merchantId, 'merchantId');
  const store = normalizeId(storeId, 'storeId');

  const data = await apiDelete(
    `${STORE_ACCESS_ENDPOINT}/${encodeURIComponent(merchant)}/${encodeURIComponent(store)}`
  );

  return {
    merchant: normalizeMerchant(data.merchant),
    store: normalizeStore(data.store),
    revokedCount: Number(data.revokedCount) || 0,
    permissions: [],
  };
}