const {
    ValidationError
} = require('./auth.validation');

function validateTenantId(value) {

    if (
        typeof value !== 'string' &&
        typeof value !== 'number'
    ) {
        throw new ValidationError('Store ID is required');
    }

    if (
        typeof value === 'number' &&
        !Number.isSafeInteger(value)
    ) {
        throw new ValidationError('Invalid store ID');
    }

    const id = String(value);

    if (!/^[1-9]\d{0,19}$/.test(id)) {
        throw new ValidationError('Invalid store ID');
    }

    return id;
}

function validateTenantContext(req) {

    const storeId = validateTenantId(
        req.params?.storeId
    );

    const sources = [
        req.body?.storeId,
        req.query?.storeId,
        req.headers?.['x-store-id'],
        req.body?.tenantId,
        req.query?.tenantId,
        req.headers?.['x-tenant-id']
    ];

    for (const value of sources) {

        if (value === undefined) {
            continue;
        }

        if (validateTenantId(value) !== storeId) {
            throw new ValidationError(
                'Conflicting tenant identifiers'
            );
        }
    }

    return storeId;
}

module.exports = {
    validateTenantId,
    validateTenantContext
};