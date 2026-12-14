const primary = require('../../config/database');
const replica = require('../../config/replica');
const {
    isReplicaHealthy,
    invalidateReplicaHealth
} = require('../../config/replica-health');


const SQL = `
    SELECT id, sku, title, category, price
    FROM products
    WHERE tenant_id = ?
      AND store_id = ?
      AND is_active = 1
      AND id > ?
    ORDER BY id
    LIMIT ?
`;

const fallbackErrors = new Set([
    'ECONNREFUSED',
    'ECONNRESET',
    'ETIMEDOUT',
    'EHOSTUNREACH',
    'ENETUNREACH',
    'EPIPE',
    'PROTOCOL_CONNECTION_LOST',
    'PROTOCOL_SEQUENCE_TIMEOUT',
    'PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR'
]);

function validateInteger(value, name, min, max) {
    if (!Number.isSafeInteger(value) ||
        value < min || value > max) {
        throw new TypeError(`Invalid ${name}`);
    }
}

async function browseProducts({
    tenantId,
    storeId,
    afterId = 0,
    limit = 50,
    requireFresh = false
}) {
    validateInteger(tenantId, 'tenantId', 1, 4294967295);
    validateInteger(storeId, 'storeId', 1, 4294967295);
    validateInteger(afterId, 'afterId', 0, Number.MAX_SAFE_INTEGER);
    validateInteger(limit, 'limit', 1, 100);

    const params = [tenantId, storeId, afterId, limit];

    if (replica && !requireFresh && await isReplicaHealthy()) {
        try {
            const [rows] = await replica.execute({
                sql: SQL,
                timeout: 2000
            }, params);

            return {
                rows,
                source: 'replica'
            };
        } catch (error) {
            if (!fallbackErrors.has(error.code)) {
                throw error;
            }

            invalidateReplicaHealth();

            console.warn(
                '[READ ROUTING] Replica unavailable:',
                error.code
            );
        }
    }

    const [rows] = await primary.execute(SQL, params);

    return {
        rows,
        source: 'primary'
    };
}

module.exports = { browseProducts };
