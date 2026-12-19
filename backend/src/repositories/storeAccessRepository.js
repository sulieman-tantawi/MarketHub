
'use strict';

const AppError = require('../utils/AppError');

const ALLOWED_PERMISSIONS = Object.freeze([
  'products:read',
  'products:write',
  'orders:read',
  'orders:fulfill',
  'analytics:read'
]);

const MAX_ACCOUNT_ID = 18446744073709551615n;
const MAX_STORE_ID = 4294967295n;

function createStoreAccessRepository({ pool, runTransaction }) {
  if (
    !pool ||
    typeof pool.execute !== 'function' ||
    typeof pool.getConnection !== 'function'
  ) {
    throw new Error('A valid MySQL promise pool is required');
  }

  if (typeof runTransaction !== 'function') {
    throw new Error('A transaction helper is required');
  }

  function validateId(value, field, maximum = MAX_ACCOUNT_ID) {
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

    const id = String(value);

    if (
      !/^[1-9]\d{0,19}$/.test(id) ||
      BigInt(id) > maximum
    ) {
      throw new AppError(400, `Invalid ${field}`);
    }

    return id;
  }

  function validatePermissions(permissions) {
    if (!Array.isArray(permissions) || permissions.length === 0) {
      throw new AppError(
        400,
        'Select at least one permission'
      );
    }

    if (
      permissions.some(
        (permission) =>
          typeof permission !== 'string' ||
          !ALLOWED_PERMISSIONS.includes(permission)
      )
    ) {
      throw new AppError(400, 'Invalid store permission');
    }

    return [...new Set(permissions)];
  }

  const grantSelect = `
    SELECT
      CAST(g.account_id AS CHAR) AS merchantId,
      CAST(g.store_id AS CHAR) AS storeId,
      g.permission,

      m.full_name AS merchantName,
      m.email AS merchantEmail,
      m.is_active AS merchantIsActive,

      s.name AS storeName,
      s.slug AS storeSlug,
      access.is_active AS storeIsActive

    FROM mh_store_grants g

    INNER JOIN mh_accounts m
      ON m.id = g.account_id

    INNER JOIN stores s
      ON s.id = g.store_id

    INNER JOIN mh_store_access access
      ON access.store_id = g.store_id
  `;

  async function listMerchants() {
    const [rows] = await pool.execute(`
      SELECT
        CAST(id AS CHAR) AS id,
        full_name AS name,
        email,
        is_active AS isActive
      FROM mh_accounts
      WHERE role = 'merchant'
      ORDER BY full_name ASC, id ASC
    `);

    return rows.map((row) => ({
      ...row,
      isActive: Number(row.isActive) === 1
    }));
  }

  async function listStores() {
    const [rows] = await pool.execute(`
      SELECT
        CAST(s.id AS CHAR) AS id,
        s.name,
        s.slug,
        access.is_active AS isActive
      FROM stores s
      INNER JOIN mh_store_access access
        ON access.store_id = s.id
      ORDER BY s.name ASC, s.id ASC
    `);

    return rows.map((row) => ({
      ...row,
      isActive: Number(row.isActive) === 1
    }));
  }

  async function listAllGrants() {
    const [rows] = await pool.execute(
      `${grantSelect}
       ORDER BY m.full_name ASC, s.name ASC, g.permission ASC`
    );

    return rows;
  }

  async function listByStore(storeId) {
    const store = validateId(
      storeId,
      'store ID',
      MAX_STORE_ID
    );

    const [rows] = await pool.execute(
      `${grantSelect}
       WHERE g.store_id = CAST(? AS UNSIGNED)
       ORDER BY m.full_name ASC, g.permission ASC`,
      [store]
    );

    return rows;
  }

  async function listByMerchant(merchantId) {
    const merchant = validateId(merchantId, 'merchant ID');

    const [rows] = await pool.execute(
      `${grantSelect}
       WHERE g.account_id = CAST(? AS UNSIGNED)
       ORDER BY s.name ASC, g.permission ASC`,
      [merchant]
    );

    return rows;
  }

  async function grant({
    merchantId,
    storeId,
    permissions,
    adminId
  }) {
    const merchant = validateId(merchantId, 'merchant ID');

    const store = validateId(
      storeId,
      'store ID',
      MAX_STORE_ID
    );

    const admin = validateId(adminId, 'admin ID');
    const selectedPermissions = validatePermissions(permissions);

    return runTransaction(
      () => pool.getConnection(),
      async (connection) => {
        // Lock and validate the acting administrator.
        const [admins] = await connection.execute(
          `SELECT id
           FROM mh_accounts
           WHERE id = CAST(? AS UNSIGNED)
             AND role = 'admin'
             AND is_active = 1
           FOR UPDATE`,
          [admin]
        );

        if (!admins.length) {
          throw new AppError(
            403,
            'Administrator account is unavailable'
          );
        }

        // Lock and retrieve the active merchant.
        const [merchants] = await connection.execute(
          `SELECT
             CAST(id AS CHAR) AS id,
             full_name AS name,
             email,
             is_active AS isActive
           FROM mh_accounts
           WHERE id = CAST(? AS UNSIGNED)
             AND role = 'merchant'
             AND is_active = 1
           FOR UPDATE`,
          [merchant]
        );

        if (!merchants.length) {
          throw new AppError(
            404,
            'Active merchant not found'
          );
        }

        // Lock and retrieve the active store.
        const [stores] = await connection.execute(
          `SELECT
             CAST(s.id AS CHAR) AS id,
             s.name,
             s.slug,
             access.is_active AS isActive
           FROM stores s
           INNER JOIN mh_store_access access
             ON access.store_id = s.id
           WHERE s.id = CAST(? AS UNSIGNED)
             AND access.is_active = 1
           FOR UPDATE`,
          [store]
        );

        if (!stores.length) {
          throw new AppError(
            404,
            'Active store not found'
          );
        }

        // Insert only explicitly selected permissions.
        // Duplicate primary keys are handled without IGNORE.
        const values = selectedPermissions
          .map(() => '(CAST(? AS UNSIGNED), CAST(? AS UNSIGNED), ?)')
          .join(', ');

        const params = selectedPermissions.flatMap(
          (permission) => [merchant, store, permission]
        );

        await connection.execute(
          `INSERT INTO mh_store_grants
            (account_id, store_id, permission)
           VALUES ${values} AS incoming
           ON DUPLICATE KEY UPDATE
             permission = incoming.permission`,
          params
        );

        // Read the effective permissions inside the same transaction.
        const [grants] = await connection.execute(
          `SELECT permission
           FROM mh_store_grants
           WHERE account_id = CAST(? AS UNSIGNED)
             AND store_id = CAST(? AS UNSIGNED)
           ORDER BY permission ASC`,
          [merchant, store]
        );

        const merchantRow = merchants[0];
        const storeRow = stores[0];

        return {
          merchantId: merchant,
          storeId: store,

          merchant: {
            ...merchantRow,
            isActive: Number(merchantRow.isActive) === 1
          },

          store: {
            ...storeRow,
            isActive: Number(storeRow.isActive) === 1
          },

          permissions: grants.map((row) => row.permission)
        };
      }
    );
  }

  async function revoke({
    merchantId,
    storeId,
    adminId
  }) {
    const merchant = validateId(merchantId, 'merchant ID');

    const store = validateId(
      storeId,
      'store ID',
      MAX_STORE_ID
    );

    const admin = validateId(adminId, 'admin ID');

    return runTransaction(
      () => pool.getConnection(),
      async (connection) => {
        // Lock and validate the acting administrator.
        const [admins] = await connection.execute(
          `SELECT id
           FROM mh_accounts
           WHERE id = CAST(? AS UNSIGNED)
             AND role = 'admin'
             AND is_active = 1
           FOR UPDATE`,
          [admin]
        );

        if (!admins.length) {
          throw new AppError(
            403,
            'Administrator account is unavailable'
          );
        }

        // Retrieve and lock the target account.
        // Do not require merchant role here: revocation must remain
        // possible after an account role change.
        const [merchants] = await connection.execute(
          `SELECT
             CAST(id AS CHAR) AS id,
             full_name AS name,
             email,
             is_active AS isActive
           FROM mh_accounts
           WHERE id = CAST(? AS UNSIGNED)
           FOR UPDATE`,
          [merchant]
        );

        if (!merchants.length) {
          throw new AppError(404, 'Merchant account not found');
        }

        // Retrieve and lock the store.
        // LEFT JOIN allows cleanup even if store access is inactive
        // or its access row is missing.
        const [stores] = await connection.execute(
          `SELECT
             CAST(s.id AS CHAR) AS id,
             s.name,
             s.slug,
             access.is_active AS isActive
           FROM stores s
           LEFT JOIN mh_store_access access
             ON access.store_id = s.id
           WHERE s.id = CAST(? AS UNSIGNED)
           FOR UPDATE`,
          [store]
        );

        if (!stores.length) {
          throw new AppError(404, 'Store not found');
        }

        // Remove only this merchant's permissions for this store.
        const [result] = await connection.execute(
          `DELETE FROM mh_store_grants
           WHERE account_id = CAST(? AS UNSIGNED)
             AND store_id = CAST(? AS UNSIGNED)`,
          [merchant, store]
        );

        if (result.affectedRows === 0) {
          throw new AppError(
            404,
            'No permissions found for this merchant and store'
          );
        }

        const merchantRow = merchants[0];
        const storeRow = stores[0];

        return {
          merchantId: merchant,
          storeId: store,

          merchant: {
            ...merchantRow,
            isActive: Number(merchantRow.isActive) === 1
          },

          store: {
            ...storeRow,
            isActive: Number(storeRow.isActive) === 1
          },

          revokedCount: result.affectedRows,
          permissions: []
        };
      }
    );
  }

  return {
    listMerchants,
    listStores,
    listAllGrants,
    listByStore,
    listByMerchant,
    grant,
    revoke
  };
}

module.exports = {
  createStoreAccessRepository,
  ALLOWED_PERMISSIONS
};
