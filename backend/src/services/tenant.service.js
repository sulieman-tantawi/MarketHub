const {
    validateTenantId
} = require('../utils/tenant.validation');

const {
    validateAccountId
} = require('../utils/account.validation');

class TenantError extends Error {

    constructor(message, statusCode = 403) {

        super(message);

        this.name = 'TenantError';

        this.statusCode = statusCode;
    }
}

function createTenantService(tenantRepository) {

    if (
        !tenantRepository ||
        typeof tenantRepository.findAccountById !== 'function' ||
        typeof tenantRepository.findStoreById !== 'function' ||
        typeof tenantRepository.getStorePermissions !== 'function'
    ) {
        throw new Error('Invalid tenant repository');
    }

    async function authorize(
        userId,
        requestedStoreId,
        permission
    ) {

        if (!userId) {
            throw new TenantError(
                'Authentication required',
                401
            );
        }

        const accountId = validateAccountId(userId);

        const storeId = validateTenantId(
            requestedStoreId
        );

        if (
            typeof permission !== 'string' ||
            !permission.trim()
        ) {
            throw new TenantError(
                'Tenant permission is required',
                403
            );
        }

        const account =
            await tenantRepository.findAccountById(
                accountId
            );

        if (!account) {
            throw new TenantError(
                'Account not found',
                401
            );
        }

        if (account.isActive !== true) {
            throw new TenantError(
                'Account is unavailable',
                403
            );
        }

        const store =
            await tenantRepository.findStoreById(
                storeId
            );

        if (
            !store ||
            String(store.id) !== storeId ||
            store.isActive !== true
        ) {
            throw new TenantError(
                'Store access denied',
                403
            );
        }

        const permissions =
            await tenantRepository.getStorePermissions(
                accountId,
                storeId
            );

        if (
            !Array.isArray(permissions) ||
            !permissions.includes(permission)
        ) {
            throw new TenantError(
                'Insufficient tenant permissions',
                403
            );
        }

        return Object.freeze({
            userId: accountId,
            storeId,
            role: account.role,
            permission
        });
    }

    return {
        authorize
    };
}

module.exports = {
    TenantError,
    createTenantService
};