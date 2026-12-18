
'use strict';

const AppError = require('../utils/AppError');

function createStoreAccessRepository({ pool, runTransaction }) {
  if (!pool || typeof pool.execute !== 'function') {
    throw new Error('A valid MySQL pool is required');
  }

  if (typeof pool.getConnection !== 'function') {
    throw new Error('A valid MySQL connection pool is required');
  }

  if (typeof runTransaction !== 'function') {
    throw new Error('A transaction helper is required');
  }

  function validateId(value, field) {
    const id = String(value ?? '');

    if (!/^[1-9]\d*$/.test(id)) {
      throw new AppError(400, `Invalid ${field}`);
    }

    return id;
  }

  function assignmentQuery(whereClause = '') {
    return `
      SELECT
        CAST(a.id AS CHAR) AS id,
        CAST(a.merchant_account_id AS CHAR) AS merchantId,
        CAST(a.store_id AS CHAR) AS storeId,
        a.status,
        a.granted_at AS grantedAt,
        CAST(a.granted_by AS CHAR) AS grantedById,
        gb.full_name AS grantedBy,
        a.revoked_at AS revokedAt,
        CAST(a.revoked_by AS CHAR) AS revokedById,
        rb.full_name AS revokedBy,

        m.full_name AS merchantName,
        m.email AS merchantEmail,
        m.is_active AS merchantIsActive,

        s.name AS storeName,
        s.slug AS storeSlug,
        access.is_active AS storeIsActive

      FROM mh_merchant_store_assignments a

      INNER JOIN mh_accounts m
        ON m.id = a.merchant_account_id

      INNER JOIN stores s
        ON s.id = a.store_id

      LEFT JOIN mh_store_access access
  ON access.store_id = s.id

      INNER JOIN mh_accounts gb
        ON gb.id = a.granted_by

      LEFT JOIN mh_accounts rb
        ON rb.id = a.revoked_by

      ${whereClause}

      ORDER BY a.granted_at DESC, a.id DESC
    `;
  }

  async function findAssignment(connection, assignmentId) {
    const [rows] = await connection.execute(
      assignmentQuery('WHERE a.id = CAST(? AS UNSIGNED)'),
      [assignmentId]
    );

    return rows[0] ?? null;
  }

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

  async function listAllAssignments() {
    const [rows] = await pool.execute(
      assignmentQuery()
    );

    return rows;
  }

  async function listByStore(storeId) {
    const id = validateId(storeId, 'store ID');

    const [rows] = await pool.execute(
      assignmentQuery('WHERE a.store_id = CAST(? AS UNSIGNED)'),
      [id]
    );

    return rows;
  }

  async function listByMerchant(merchantId) {
    const id = validateId(merchantId, 'merchant ID');

    const [rows] = await pool.execute(
      assignmentQuery(
        'WHERE a.merchant_account_id = CAST(? AS UNSIGNED)'
      ),
      [id]
    );

    return rows;
  }

  async function grant({ merchantId, storeId, adminId }) {
    const merchant = validateId(merchantId, 'merchant ID');
    const store = validateId(storeId, 'store ID');
    const admin = validateId(adminId, 'admin ID');

    return runTransaction(
      () => pool.getConnection(),
      async (connection) => {
        // Verify that the acting account is an active administrator.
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

        // Verify that the target account is an active merchant.
        const [merchants] = await connection.execute(
          `SELECT id, role, is_active
           FROM mh_accounts
           WHERE id = CAST(? AS UNSIGNED)
           FOR UPDATE`,
          [merchant]
        );

        const merchantRow = merchants[0];

        if (!merchantRow || merchantRow.role !== 'merchant') {
          throw new AppError(404, 'Merchant not found');
        }

        if (Number(merchantRow.is_active) !== 1) {
          throw new AppError(409, 'Merchant account is suspended');
        }

        // Verify that the target store exists and is active.
        const [stores] = await connection.execute(
          `SELECT s.id, access.is_active
           FROM stores s
           INNER JOIN mh_store_access access
             ON access.store_id = s.id
           WHERE s.id = CAST(? AS UNSIGNED)
           FOR UPDATE`,
          [store]
        );

        const storeRow = stores[0];

        if (!storeRow) {
          throw new AppError(404, 'Store not found');
        }

        if (Number(storeRow.is_active) !== 1) {
          throw new AppError(409, 'Store is inactive');
        }

        // The database unique key prevents duplicate active assignments.
        await connection.execute(
          `INSERT INTO mh_merchant_store_assignments
            (
              merchant_account_id,
              store_id,
              status,
              granted_by
            )
           VALUES
            (
              CAST(? AS UNSIGNED),
              CAST(? AS UNSIGNED),
              'active',
              CAST(? AS UNSIGNED)
            )`,
          [merchant, store, admin]
        );

        const [[inserted]] = await connection.query(
          'SELECT CAST(LAST_INSERT_ID() AS CHAR) AS id'
        );

        return findAssignment(connection, inserted.id);
      }
    );
  }

  async function revoke({ assignmentId, adminId }) {
    const id = validateId(assignmentId, 'assignment ID');
    const admin = validateId(adminId, 'admin ID');

    return runTransaction(
      () => pool.getConnection(),
      async (connection) => {
        // Verify that the acting account is an active administrator.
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

        // Lock the assignment before changing its status.
        const [assignments] = await connection.execute(
          `SELECT id, status
           FROM mh_merchant_store_assignments
           WHERE id = CAST(? AS UNSIGNED)
           FOR UPDATE`,
          [id]
        );

        const assignment = assignments[0];

        if (!assignment) {
          throw new AppError(404, 'Assignment not found');
        }

        if (assignment.status !== 'active') {
          throw new AppError(409, 'Assignment is already revoked');
        }

        await connection.execute(
          `UPDATE mh_merchant_store_assignments
           SET
             status = 'revoked',
             revoked_by = CAST(? AS UNSIGNED),
             revoked_at = CURRENT_TIMESTAMP
           WHERE id = CAST(? AS UNSIGNED)
             AND status = 'active'`,
          [admin, id]
        );

        return findAssignment(connection, id);
      }
    );
  }

  return {
    listMerchants,
    listStores,
    listAllAssignments,
    listByStore,
    listByMerchant,
    grant,
    revoke
  };
}

module.exports = { createStoreAccessRepository };
