'use strict';

const AppError = require('../utils/AppError');

function createStoreAccessService(repository) {
  if (!repository) {
    throw new Error('Store Access repository is required');
  }

  const requiredMethods = [
    'listMerchants',
    'listStores',
    'listAllAssignments',
    'listByStore',
    'listByMerchant',
    'grant',
    'revoke'
  ];

  for (const method of requiredMethods) {
    if (typeof repository[method] !== 'function') {
      throw new Error(`Store Access repository must implement ${method}()`);
    }
  }

  function validateOptionalId(value, field) {
    if (value === undefined || value === null || value === '') {
      return null;
    }

    const id = String(value).trim();

    if (!/^[1-9]\d*$/.test(id)) {
      throw new AppError(400, `Invalid ${field}`);
    }

    return id;
  }

  function toMerchant(row) {
  return {
    id: String(row.merchantId ?? row.id),
    name: row.merchantName ?? row.name,
    email: row.email ?? row.merchantEmail,
    status: Number(row.isActive ?? row.merchantIsActive) === 1
      ? 'active'
      : 'suspended',
  };
}

function toStore(row) {
  return {
    id: String(row.storeId ?? row.id),
    name: row.storeName ?? row.name,
    slug: row.slug ?? row.storeSlug,
    status: Number(row.isActive ?? row.storeIsActive) === 1
      ? 'active'
      : 'inactive',
  };
}

  function toGrant(row) {
    return {
      id: row.id,
      merchantId: row.merchantId,
      storeId: row.storeId,
      status: row.status,
      grantedAt: row.grantedAt,
      grantedBy: row.grantedBy,
      revokedAt: row.revokedAt,
      revokedBy: row.revokedBy
    };
  }

  function sortGrants(grants) {
    return grants.sort((a, b) => {
      if (a.status !== b.status) {
        return a.status === 'active' ? -1 : 1;
      }

      return new Date(b.grantedAt) - new Date(a.grantedAt);
    });
  }

  function mapStoreAccess(stores, assignments) {
    return stores.map((storeRow) => ({
      store: toStore(storeRow),
      grants: sortGrants(
        assignments
          .filter((assignment) => assignment.storeId === storeRow.id)
          .map((assignment) => ({
            ...toGrant(assignment),
            merchant: toMerchant(assignment)
          }))
      )
    }));
  }

  function mapMerchantAccess(merchants, assignments) {
    return merchants
      .map((merchantRow) => ({
        merchant: toMerchant(merchantRow),
        grants: sortGrants(
          assignments
            .filter((assignment) => assignment.merchantId === merchantRow.id)
            .map((assignment) => ({
              ...toGrant(assignment),
              store: toStore(assignment)
            }))
        )
      }))
      .sort((a, b) => a.merchant.name.localeCompare(b.merchant.name));
  }

  async function getStoreAccess({ storeId } = {}) {
    const id = validateOptionalId(storeId, 'store ID');

    if (id) {
      const [stores, assignments] = await Promise.all([
        repository.listStores(),
        repository.listByStore(id)
      ]);

      const selectedStore = stores.filter((store) => store.id === id);

      if (selectedStore.length === 0) {
        throw new AppError(404, 'Store not found');
      }

      return mapStoreAccess(selectedStore, assignments);
    }

    const [stores, assignments] = await Promise.all([
      repository.listStores(),
      repository.listAllAssignments()
    ]);

    return mapStoreAccess(stores, assignments);
  }

  async function getMerchantAccess({ merchantId } = {}) {
    const id = validateOptionalId(merchantId, 'merchant ID');

    if (id) {
      const [merchants, assignments] = await Promise.all([
        repository.listMerchants(),
        repository.listByMerchant(id)
      ]);

      const selectedMerchant = merchants.filter((merchant) => merchant.id === id);

      if (selectedMerchant.length === 0) {
        throw new AppError(404, 'Merchant not found');
      }

      return mapMerchantAccess(selectedMerchant, assignments);
    }

    const [merchants, assignments] = await Promise.all([
      repository.listMerchants(),
      repository.listAllAssignments()
    ]);

    return mapMerchantAccess(merchants, assignments);
  }

  async function grantStoreAccess({ merchantId, storeId, adminId } = {}) {
    if (!merchantId || !storeId || !adminId) {
      throw new AppError(400, 'merchantId, storeId and authenticated admin are required');
    }

    try {
      const grant = await repository.grant({
        merchantId,
        storeId,
        adminId
      });

      if (!grant) {
        throw new AppError(500, 'Could not retrieve the created assignment');
      }

      const [merchants, stores] = await Promise.all([
        repository.listMerchants(),
        repository.listStores()
      ]);

      const merchant = merchants.find((item) => item.id === grant.merchantId);
      const store = stores.find((item) => item.id === grant.storeId);

      if (!merchant || !store) {
        throw new AppError(500, 'Created assignment details could not be retrieved');
      }

      return {
        grant: toGrant(grant),
        merchant: toMerchant(merchant),
        store: toStore(store)
      };
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new AppError(409, 'Merchant already has active access to this store');
      }

      throw error;
    }
  }

  async function revokeStoreAccess({ assignmentId, adminId } = {}) {
    if (!assignmentId || !adminId) {
      throw new AppError(400, 'assignmentId and authenticated admin are required');
    }

    const grant = await repository.revoke({
      assignmentId,
      adminId
    });

    if (!grant) {
      throw new AppError(500, 'Could not retrieve the revoked assignment');
    }

    const [merchants, stores] = await Promise.all([
      repository.listMerchants(),
      repository.listStores()
    ]);

    const merchant = merchants.find((item) => item.id === grant.merchantId);
    const store = stores.find((item) => item.id === grant.storeId);

    if (!merchant || !store) {
      throw new AppError(500, 'Revoked assignment details could not be retrieved');
    }

    return {
      grant: toGrant(grant),
      merchant: toMerchant(merchant),
      store: toStore(store)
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
