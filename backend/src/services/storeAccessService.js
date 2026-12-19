
'use strict';

const AppError = require('../utils/AppError');

const MAX_ACCOUNT_ID = 18446744073709551615n;
const MAX_STORE_ID = 4294967295n;

function createStoreAccessService(repository) {
  if (!repository) {
    throw new Error('Store Access repository is required');
  }

  const requiredMethods = [
    'listMerchants',
    'listStores',
    'listAllGrants',
    'listByStore',
    'listByMerchant',
    'grant',
    'revoke'
  ];

  for (const method of requiredMethods) {
    if (typeof repository[method] !== 'function') {
      throw new Error(
        `Store Access repository must implement ${method}()`
      );
    }
  }

  function validateOptionalId(value, field, maximum) {
    if (value === undefined || value === null || value === '') {
      return null;
    }

    if (
      typeof value !== 'string' &&
      typeof value !== 'number'
    ) {
      throw new AppError(400, `Invalid ${field}`);
    }

    if (
      typeof value === 'number' &&
      !Number.isSafeInteger(value)
    ) {
      throw new AppError(400, `Invalid ${field}`);
    }

    const id = String(value).trim();

    if (
      !/^[1-9]\d{0,19}$/.test(id) ||
      BigInt(id) > maximum
    ) {
      throw new AppError(400, `Invalid ${field}`);
    }

    return id;
  }

  function toMerchant(row) {
    return {
      id: String(row.id ?? row.merchantId),
      name: row.name ?? row.merchantName,
      email: row.email ?? row.merchantEmail,
      status:
        Number(row.isActive ?? row.merchantIsActive) === 1 ||
        row.isActive === true
          ? 'active'
          : 'suspended'
    };
  }

  function toStore(row) {
    return {
      id: String(row.id ?? row.storeId),
      name: row.name ?? row.storeName,
      slug: row.slug ?? row.storeSlug,
      status:
        Number(row.isActive ?? row.storeIsActive) === 1 ||
        row.isActive === true
          ? 'active'
          : 'inactive'
    };
  }

  function groupGrantsByMerchant(rows) {
    const groups = new Map();

    for (const row of rows) {
      let group = groups.get(row.merchantId);

      if (!group) {
        group = {
          merchant: toMerchant(row),
          permissions: []
        };

        groups.set(row.merchantId, group);
      }

      group.permissions.push(row.permission);
    }

    return [...groups.values()]
      .map((group) => ({
        ...group,
        permissions: [...new Set(group.permissions)].sort()
      }))
      .sort((a, b) =>
        a.merchant.name.localeCompare(b.merchant.name)
      );
  }

  function groupGrantsByStore(rows) {
    const groups = new Map();

    for (const row of rows) {
      let group = groups.get(row.storeId);

      if (!group) {
        group = {
          store: toStore(row),
          permissions: []
        };

        groups.set(row.storeId, group);
      }

      group.permissions.push(row.permission);
    }

    return [...groups.values()]
      .map((group) => ({
        ...group,
        permissions: [...new Set(group.permissions)].sort()
      }))
      .sort((a, b) =>
        a.store.name.localeCompare(b.store.name)
      );
  }

  async function getStoreAccess({ storeId } = {}) {
    const id = validateOptionalId(
      storeId,
      'store ID',
      MAX_STORE_ID
    );

    const [stores, grants] = await Promise.all([
      repository.listStores(),
      id
        ? repository.listByStore(id)
        : repository.listAllGrants()
    ]);

    const selectedStores = id
      ? stores.filter((store) => String(store.id) === id)
      : stores;

    if (id && selectedStores.length === 0) {
      throw new AppError(404, 'Store not found');
    }

    return selectedStores.map((store) => ({
      store: toStore(store),
      grants: groupGrantsByMerchant(
        grants.filter(
          (grant) => String(grant.storeId) === String(store.id)
        )
      )
    }));
  }

  async function getMerchantAccess({ merchantId } = {}) {
    const id = validateOptionalId(
      merchantId,
      'merchant ID',
      MAX_ACCOUNT_ID
    );

    const [merchants, grants] = await Promise.all([
      repository.listMerchants(),
      id
        ? repository.listByMerchant(id)
        : repository.listAllGrants()
    ]);

    const selectedMerchants = id
      ? merchants.filter(
          (merchant) => String(merchant.id) === id
        )
      : merchants;

    if (id && selectedMerchants.length === 0) {
      throw new AppError(404, 'Merchant not found');
    }

    return selectedMerchants.map((merchant) => ({
      merchant: toMerchant(merchant),
      grants: groupGrantsByStore(
        grants.filter(
          (grant) => String(grant.merchantId) === String(merchant.id)
        )
      )
    }));
  }

  async function grantStoreAccess({
    merchantId,
    storeId,
    permissions,
    adminId
  } = {}) {
    if (
      merchantId === undefined ||
      storeId === undefined ||
      adminId === undefined
    ) {
      throw new AppError(
        400,
        'merchantId, storeId and authenticated admin are required'
      );
    }

    const result = await repository.grant({
      merchantId,
      storeId,
      permissions,
      adminId
    });

    return {
      merchant: toMerchant(result.merchant),
      store: toStore(result.store),
      permissions: result.permissions
    };
  }

  async function revokeStoreAccess({
    merchantId,
    storeId,
    adminId
  } = {}) {
    if (
      merchantId === undefined ||
      storeId === undefined ||
      adminId === undefined
    ) {
      throw new AppError(
        400,
        'merchantId, storeId and authenticated admin are required'
      );
    }

    const result = await repository.revoke({
      merchantId,
      storeId,
      adminId
    });

    return {
      merchant: toMerchant(result.merchant),
      store: toStore(result.store),
      revokedCount: result.revokedCount,
      permissions: []
    };
  }

  return {
    getStoreAccess,
    getMerchantAccess,
    grantStoreAccess,
    revokeStoreAccess
  };
}

module.exports = { createStoreAccessService };
