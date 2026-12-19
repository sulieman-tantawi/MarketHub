
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const AppError = require('../utils/AppError');

const {
  createStoreAccessRepository,
  ALLOWED_PERMISSIONS
} = require('../repositories/storeAccessRepository');

const {
  createStoreAccessService
} = require('../services/storeAccessService');

const is400 = (error) =>
  error instanceof AppError && error.statusCode === 400;

function createRepository(connection) {
  let transactionCalls = 0;

  const pool = {
    execute: async () => [[], []],
    getConnection: async () => connection
  };

  const runTransaction = async (getConnection, work) => {
    transactionCalls++;
    return work(await getConnection());
  };

  return {
    repository: createStoreAccessRepository({
      pool,
      runTransaction
    }),
    getTransactionCalls: () => transactionCalls
  };
}

function createServiceRepository(overrides = {}) {
  const merchant = {
    id: '10',
    name: 'Merchant A',
    email: 'a@example.com',
    isActive: 1
  };

  const store = {
    id: '5',
    name: 'Store A',
    slug: 'store-a',
    isActive: 1
  };

  const grants = [
    {
      merchantId: '10',
      merchantName: 'Merchant A',
      merchantEmail: 'a@example.com',
      merchantIsActive: 1,
      storeId: '5',
      storeName: 'Store A',
      storeSlug: 'store-a',
      storeIsActive: 1,
      permission: 'orders:read'
    },
    {
      merchantId: '10',
      merchantName: 'Merchant A',
      merchantEmail: 'a@example.com',
      merchantIsActive: 1,
      storeId: '5',
      storeName: 'Store A',
      storeSlug: 'store-a',
      storeIsActive: 1,
      permission: 'products:read'
    }
  ];

  return {
    listMerchants: async () => [merchant],
    listStores: async () => [store],
    listAllGrants: async () => grants,
    listByStore: async () => grants,
    listByMerchant: async () => grants,

    grant: async () => ({
      merchantId: '10',
      storeId: '5',
      merchant,
      store,
      permissions: ['products:read']
    }),

    revoke: async () => ({
      merchantId: '10',
      storeId: '5',
      merchant,
      store,
      revokedCount: 2,
      permissions: []
    }),

    ...overrides
  };
}


function createConnection() {
  const calls = [];

  return {
    calls,

    async execute(sql, params = []) {
      calls.push({ sql, params });

      if (
        sql.includes('FROM mh_accounts') &&
        sql.includes("role = 'admin'")
      ) {
        return [[{ id: '10' }], []];
      }

      if (
        sql.includes('FROM mh_accounts') &&
        sql.includes("role = 'merchant'")
      ) {
        return [[{
          id: '9007199254740993',
          name: 'Merchant A',
          email: 'a@example.com',
          isActive: 1
        }], []];
      }

      if (
        sql.includes('FROM mh_accounts') &&
        sql.includes('FOR UPDATE')
      ) {
        return [[{
          id: '9007199254740993',
          name: 'Merchant A',
          email: 'a@example.com',
          isActive: 0
        }], []];
      }

      if (
        sql.includes('FROM stores') &&
        sql.includes('mh_store_access')
      ) {
        return [[{
          id: '5',
          name: 'Store A',
          slug: 'store-a',
          isActive: 1
        }], []];
      }

      if (
        sql.includes('INSERT INTO mh_store_grants') &&
        sql.includes('ON DUPLICATE KEY UPDATE')
      ) {
        return [{ affectedRows: 2 }, []];
      }

      if (
        sql.includes('SELECT') &&
        sql.includes('FROM mh_store_grants')
      ) {
        return [[
          { permission: 'orders:read' },
          { permission: 'products:read' }
        ], []];
      }

      if (sql.includes('DELETE FROM mh_store_grants')) {
        return [{ affectedRows: 2 }, []];
      }

      return [[], []];
    }
  };
}


test('allowed permissions contain exactly the five supported permissions', () => {
  assert.deepEqual([...ALLOWED_PERMISSIONS].sort(), [
    'analytics:read',
    'orders:fulfill',
    'orders:read',
    'products:read',
    'products:write'
  ]);
});

test('repository rejects invalid merchant, store and admin IDs', async () => {
  const { repository, getTransactionCalls } = createRepository(createConnection());

  await assert.rejects(
    repository.grant({
      merchantId: '0',
      storeId: '5',
      permissions: ['products:read'],
      adminId: '10'
    }),
    is400
  );

  await assert.rejects(
    repository.grant({
      merchantId: '9007199254740993',
      storeId: '4294967296',
      permissions: ['products:read'],
      adminId: '10'
    }),
    is400
  );

  await assert.rejects(
    repository.revoke({
      merchantId: '9007199254740993',
      storeId: '5',
      adminId: '1.5'
    }),
    is400
  );

  assert.equal(getTransactionCalls(), 0);
});

test('repository rejects empty or unsupported permission lists', async () => {
  const { repository, getTransactionCalls } = createRepository(createConnection());

  const base = {
    merchantId: '9007199254740993',
    storeId: '5',
    adminId: '10'
  };

  await assert.rejects(
    repository.grant({ ...base, permissions: [] }),
    is400
  );

  await assert.rejects(
    repository.grant({ ...base, permissions: ['products:delete'] }),
    is400
  );

  await assert.rejects(
    repository.grant({ ...base, permissions: 'products:read' }),
    is400
  );

  assert.equal(getTransactionCalls(), 0);
});

test('repository preserves BIGINT IDs and deduplicates selected permissions', async () => {
  const connection = createConnection();
  const { repository } = createRepository(connection);

  const result = await repository.grant({
    merchantId: '9007199254740993',
    storeId: '5',
    adminId: '10',
    permissions: [
      'products:read',
      'orders:read',
      'products:read'
    ]
  });

  assert.equal(result.merchantId, '9007199254740993');
  assert.equal(result.storeId, '5');
  assert.deepEqual(result.merchant, {
  id: '9007199254740993',
  name: 'Merchant A',
  email: 'a@example.com',
  isActive: true
});

assert.deepEqual(result.store, {
  id: '5',
  name: 'Store A',
  slug: 'store-a',
  isActive: true
});

  assert.deepEqual(result.permissions, [
    'orders:read',
    'products:read'
  ]);

  const insert = connection.calls.find((call) =>
    call.sql.includes('INSERT INTO mh_store_grants') &&
call.sql.includes('ON DUPLICATE KEY UPDATE')
  );

  assert.ok(insert);
  assert.deepEqual(insert.params, [
    '9007199254740993',
    '5',
    'products:read',
    '9007199254740993',
    '5',
    'orders:read'
  ]);
});


test('repository revokes only the requested merchant-store grants and returns entity details', async () => {
  const connection = createConnection();
  const { repository } = createRepository(connection);

  const result = await repository.revoke({
    merchantId: '9007199254740993',
    storeId: '5',
    adminId: '10'
  });

  assert.deepEqual(result, {
    merchantId: '9007199254740993',
    storeId: '5',

    merchant: {
      id: '9007199254740993',
      name: 'Merchant A',
      email: 'a@example.com',
      isActive: false
    },

    store: {
      id: '5',
      name: 'Store A',
      slug: 'store-a',
      isActive: true
    },

    revokedCount: 2,
    permissions: []
  });

  const deletion = connection.calls.find((call) =>
    call.sql.includes('DELETE FROM mh_store_grants')
  );

  assert.ok(deletion);

  assert.deepEqual(deletion.params, [
    '9007199254740993',
    '5'
  ]);
});


test('service groups store access permissions by merchant', async () => {
  const service = createStoreAccessService(createServiceRepository());

  const result = await service.getStoreAccess();

  assert.equal(result.length, 1);
  assert.equal(result[0].store.id, '5');
  assert.equal(result[0].grants.length, 1);

  assert.deepEqual(result[0].grants[0], {
    merchant: {
      id: '10',
      name: 'Merchant A',
      email: 'a@example.com',
      status: 'active'
    },
    permissions: [
      'orders:read',
      'products:read'
    ]
  });
});

test('service groups merchant access permissions by store', async () => {
  const service = createStoreAccessService(createServiceRepository());

  const result = await service.getMerchantAccess();

  assert.equal(result.length, 1);
  assert.equal(result[0].merchant.id, '10');
  assert.equal(result[0].grants.length, 1);

  assert.deepEqual(result[0].grants[0], {
    store: {
      id: '5',
      name: 'Store A',
      slug: 'store-a',
      status: 'active'
    },
    permissions: [
      'orders:read',
      'products:read'
    ]
  });
});

test('service rejects invalid optional store and merchant IDs', async () => {
  const service = createStoreAccessService(createServiceRepository());

  await assert.rejects(
    service.getStoreAccess({ storeId: '4294967296' }),
    is400
  );

  await assert.rejects(
    service.getMerchantAccess({ merchantId: '18446744073709551616' }),
    is400
  );
});

test('service returns 404 when the requested store does not exist', async () => {
  const service = createStoreAccessService(
    createServiceRepository({
      listStores: async () => [],
      listByStore: async () => []
    })
  );

  await assert.rejects(
    service.getStoreAccess({ storeId: '5' }),
    (error) => error instanceof AppError && error.statusCode === 404
  );
});

test('service requires authenticated admin ID before granting or revoking', async () => {
  const service = createStoreAccessService(createServiceRepository());

  await assert.rejects(
    service.grantStoreAccess({
      merchantId: '10',
      storeId: '5',
      permissions: ['products:read']
    }),
    is400
  );

  await assert.rejects(
    service.revokeStoreAccess({
      merchantId: '10',
      storeId: '5'
    }),
    is400
  );
});



test('service returns grant and revoke details without reloading merchant or store lists', async () => {
  let merchantListCalls = 0;
  let storeListCalls = 0;

  const serviceRepository = createServiceRepository({
    listMerchants: async () => {
      merchantListCalls++;
      throw new Error('Unexpected merchant list reload');
    },

    listStores: async () => {
      storeListCalls++;
      throw new Error('Unexpected store list reload');
    }
  });

  const service = createStoreAccessService(serviceRepository);

  const granted = await service.grantStoreAccess({
    merchantId: '10',
    storeId: '5',
    adminId: '99',
    permissions: ['products:read']
  });

  assert.deepEqual(granted, {
    merchant: {
      id: '10',
      name: 'Merchant A',
      email: 'a@example.com',
      status: 'active'
    },
    store: {
      id: '5',
      name: 'Store A',
      slug: 'store-a',
      status: 'active'
    },
    permissions: ['products:read']
  });

  const revoked = await service.revokeStoreAccess({
    merchantId: '10',
    storeId: '5',
    adminId: '99'
  });

  assert.deepEqual(revoked, {
    merchant: {
      id: '10',
      name: 'Merchant A',
      email: 'a@example.com',
      status: 'active'
    },
    store: {
      id: '5',
      name: 'Store A',
      slug: 'store-a',
      status: 'active'
    },
    revokedCount: 2,
    permissions: []
  });

  assert.equal(merchantListCalls, 0);
  assert.equal(storeListCalls, 0);
});
