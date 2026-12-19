'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const mysql = require('mysql2/promise');

const {
  createStoreAccessRepository
} = require('../repositories/storeAccessRepository');

const EXPECTED = {
  host: '127.0.0.1',
  port: '23346',
  database: 'markethub_store_access_test',
  user: 'mh_store_access_test'
};

const ENV_KEYS = {
  host: 'HOST',
  port: 'PORT',
  database: 'NAME',
  user: 'USER'
};

let pool;
let repository;

const IDS = {
  admin: '1',
  inactiveAdmin: '4',
  merchant: '2',
  secondMerchant: '3',
  inactiveMerchant: '5',
  roleChangedMerchant: '6',
  largeMerchant: '9007199254740993',
  storeA: '101',
  storeB: '102',
  inactiveStore: '103'
};

const P = {
  productRead: 'products:read',
  productWrite: 'products:write',
  ordersRead: 'orders:read',
  ordersFulfill: 'orders:fulfill',
  analyticsRead: 'analytics:read'
};

async function runTransaction(getConnection, work) {
  const connection = await getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    const result = await work(connection);

    await connection.commit();
    transactionStarted = false;

    return result;
  } catch (error) {
    if (transactionStarted) {
      try {
        await connection.rollback();
      } catch {
        // Preserve the original transaction error.
      }
    }

    throw error;
  } finally {
    connection.release();
  }
}

async function grant(merchantId, storeId, permissions, adminId = IDS.admin) {
  return repository.grant({
    merchantId,
    storeId,
    permissions,
    adminId
  });
}

async function revoke(merchantId, storeId, adminId = IDS.admin) {
  return repository.revoke({
    merchantId,
    storeId,
    adminId
  });
}

async function getPermissions(merchantId, storeId) {
  const [rows] = await pool.execute(
    `SELECT permission
     FROM mh_store_grants
     WHERE account_id = CAST(? AS UNSIGNED)
       AND store_id = CAST(? AS UNSIGNED)
     ORDER BY permission`,
    [merchantId, storeId]
  );

  return rows.map((row) => row.permission).sort();
}

async function expectStatus(promise, statusCode) {
  await assert.rejects(promise, (error) => {
    assert.equal(error.statusCode, statusCode);
    return true;
  });
}

before(async () => {
  for (const [key, expected] of Object.entries(EXPECTED)) {
    const envName = `MARKETHUB_TEST_DB_${ENV_KEYS[key]}`;

    if (process.env[envName] !== expected) {
      throw new Error(
        `Unsafe test configuration: ${envName} must equal ${expected}`
      );
    }
  }

  if (!process.env.MARKETHUB_TEST_DB_PASSWORD) {
    throw new Error('MARKETHUB_TEST_DB_PASSWORD is required');
  }

  pool = mysql.createPool({
    host: EXPECTED.host,
    port: Number(EXPECTED.port),
    user: EXPECTED.user,
    password: process.env.MARKETHUB_TEST_DB_PASSWORD,
    database: EXPECTED.database,
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0,
    supportBigNumbers: true,
    bigNumberStrings: true,
    multipleStatements: true
  });

  const [identity] = await pool.query(`
    SELECT
      DATABASE() AS databaseName,
      CURRENT_USER() AS currentUser,
      @@hostname AS serverHost
  `);

  const actual = identity[0];

  assert.equal(actual.databaseName, EXPECTED.database);
  assert.ok(
    actual.currentUser.startsWith(`${EXPECTED.user}@`),
    `Unexpected MySQL user: ${actual.currentUser}`
  );

  const fixturePath = path.join(
    __dirname,
    'fixtures',
    'store-access.mysql.sql'
  );

  const fixture = fs.readFileSync(fixturePath, 'utf8');

const statements = fixture
  .split(';')
  .map((statement) =>
    statement
      .split('\n')
      .filter((line) => !line.trim().startsWith('--'))
      .join('\n')
      .trim()
  )
  .filter(Boolean);

  const fixtureConnection = await pool.getConnection();
  try {
    for (const statement of statements) {
      await fixtureConnection.query(statement);
    }
  } finally {
    fixtureConnection.release();
  }

  await pool.execute(
    `INSERT INTO stores (id, name, slug)
     VALUES
       (101, 'Test Store A', 'test-store-a'),
       (102, 'Test Store B', 'test-store-b'),
       (103, 'Inactive Test Store', 'inactive-test-store')`
  );

  await pool.execute(
    `INSERT INTO mh_accounts
      (id, email, full_name, role, is_active)
     VALUES
      (1, 'admin@test.local', 'Test Admin', 'admin', 1),
      (2, 'merchant@test.local', 'Merchant One', 'merchant', 1),
      (3, 'merchant2@test.local', 'Merchant Two', 'merchant', 1),
      (4, 'inactive-admin@test.local', 'Inactive Admin', 'admin', 0),
      (5, 'inactive-merchant@test.local', 'Inactive Merchant', 'merchant', 0),
      (6, 'role-changed@test.local', 'Role Changed Merchant', 'merchant', 1),
      (9007199254740993, 'large-id@test.local', 'Large ID Merchant', 'merchant', 1)`
  );


  await pool.execute(
    `INSERT INTO mh_store_access (store_id, is_active)
     VALUES
       (101, 1),
       (102, 1),
       (103, 0)`
  );

  repository = createStoreAccessRepository({
    pool,
    runTransaction
  });

  console.log(
    `Store Access MySQL tests connected to ${actual.databaseName} as ${actual.currentUser}`
  );
});

after(async () => {
  if (pool) {
    await pool.end();
  }
});

test('lists merchants and stores from the real database', async () => {
  const merchants = await repository.listMerchants();
  const stores = await repository.listStores();

  assert.ok(merchants.some((item) => item.id === IDS.merchant));
  assert.ok(stores.some((item) => item.id === IDS.storeA));
  assert.equal(
    stores.find((item) => item.id === IDS.inactiveStore).isActive,
    false
  );
});

test('grants only explicitly selected permissions', async () => {
  await grant(IDS.merchant, IDS.storeA, [
    P.productRead,
    P.ordersRead
  ]);

  assert.deepEqual(
    await getPermissions(IDS.merchant, IDS.storeA),
    [P.ordersRead, P.productRead].sort()
  );
});

test('duplicate grant does not create duplicate rows', async () => {
  await grant(IDS.merchant, IDS.storeA, [
    P.productRead,
    P.productRead
  ]);

  const permissions = await getPermissions(
    IDS.merchant,
    IDS.storeA
  );

  assert.equal(
    permissions.filter((item) => item === P.productRead).length,
    1
  );
});

test('regrant adds selected permissions without removing existing ones', async () => {
  await grant(IDS.merchant, IDS.storeA, [P.analyticsRead]);

  assert.deepEqual(
    await getPermissions(IDS.merchant, IDS.storeA),
    [P.analyticsRead, P.ordersRead, P.productRead].sort()
  );
});

test('revoke removes only the selected merchant-store pair', async () => {
  await grant(IDS.secondMerchant, IDS.storeA, [P.ordersFulfill]);
  await grant(IDS.merchant, IDS.storeB, [P.productWrite]);

  const result = await revoke(IDS.merchant, IDS.storeA);

  assert.equal(result.revokedCount, 3);
  assert.deepEqual(
    await getPermissions(IDS.merchant, IDS.storeA),
    []
  );

  assert.deepEqual(
    await getPermissions(IDS.secondMerchant, IDS.storeA),
    [P.ordersFulfill]
  );

  assert.deepEqual(
    await getPermissions(IDS.merchant, IDS.storeB),
    [P.productWrite]
  );
});

test('regrant after revoke does not restore previously deleted permissions', async () => {
  await grant(IDS.merchant, IDS.storeA, [P.productRead]);
  await revoke(IDS.merchant, IDS.storeA);

  await grant(IDS.merchant, IDS.storeA, [P.ordersRead]);

  assert.deepEqual(
    await getPermissions(IDS.merchant, IDS.storeA),
    [P.ordersRead]
  );
});

test('grant rejects an inactive administrator', async () => {
  await expectStatus(
    grant(IDS.merchant, IDS.storeA, [P.productRead], IDS.inactiveAdmin),
    403
  );
});

test('revoke rejects an inactive administrator', async () => {
  await expectStatus(
    revoke(IDS.merchant, IDS.storeA, IDS.inactiveAdmin),
    403
  );
});

test('grant rejects an inactive merchant', async () => {
  await expectStatus(
    grant(IDS.inactiveMerchant, IDS.storeA, [P.productRead]),
    404
  );
});

test('grant rejects an inactive store', async () => {
  await expectStatus(
    grant(IDS.merchant, IDS.inactiveStore, [P.productRead]),
    404
  );
});

test('revoke remains possible after merchant role changes', async () => {
  await grant(IDS.roleChangedMerchant, IDS.storeA, [P.ordersRead]);

  await pool.execute(
    `UPDATE mh_accounts SET role = 'customer' WHERE id = CAST(? AS UNSIGNED)`,
    [IDS.roleChangedMerchant]
  );

  const result = await revoke(IDS.roleChangedMerchant, IDS.storeA);

  assert.equal(result.revokedCount, 1);
  assert.deepEqual(
    await getPermissions(IDS.roleChangedMerchant, IDS.storeA),
    []
  );
});

test('preserves BIGINT account IDs beyond JavaScript safe integer range', async () => {
  await grant(IDS.largeMerchant, IDS.storeA, [P.analyticsRead]);

  assert.deepEqual(
    await getPermissions(IDS.largeMerchant, IDS.storeA),
    [P.analyticsRead]
  );

  const rows = await repository.listByMerchant(IDS.largeMerchant);

  assert.ok(rows.length > 0);
  assert.ok(rows.every((row) => row.merchantId === IDS.largeMerchant));
});

test('concurrent grants preserve all explicitly selected permissions', async () => {
  await Promise.all([
    grant(IDS.merchant, IDS.storeB, [P.productRead]),
    grant(IDS.merchant, IDS.storeB, [P.ordersRead]),
    grant(IDS.merchant, IDS.storeB, [P.analyticsRead])
  ]);

  assert.deepEqual(
    await getPermissions(IDS.merchant, IDS.storeB),
    [P.analyticsRead, P.ordersRead, P.productRead, P.productWrite].sort()
  );
});

test('revoke returns 404 when the merchant-store pair has no grants', async () => {
  await expectStatus(
    revoke(IDS.secondMerchant, IDS.storeB),
    404
  );
});
