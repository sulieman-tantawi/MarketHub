const {
    TenantError
} = require('../services/tenant.service');

const {
    ValidationError
} = require('../utils/auth.validation');

const {
    validateTenantContext
} = require('../utils/tenant.validation');

function createTenantMiddleware(tenantService) {

    if (
        !tenantService ||
        typeof tenantService.authorize !== 'function'
    ) {
        throw new Error('Invalid tenant service');
    }

    function requireTenantPermission(permission) {

        if (
            typeof permission !== 'string' ||
            !permission.trim()
        ) {
            throw new Error(
                'Tenant permission must be specified'
            );
        }

        return async function (req, res, next) {

            try {

                if (!req.user?.id) {
                    return res.status(401).json({
                        message: 'Authentication required'
                    });
                }

                const storeId =
                    validateTenantContext(req);

                const tenant =
                    await tenantService.authorize(
                        req.user.id,
                        storeId,
                        permission
                    );

                req.tenant = tenant;

                return next();

            } catch (error) {

                if (
                    error instanceof TenantError ||
                    error instanceof ValidationError
                ) {
                    return res.status(
                        error.statusCode
                    ).json({
                        message: error.message
                    });
                }

                console.error(
                    'Tenant authorization failed'
                );

                return res.status(500).json({
                    message: 'Internal server error'
                });
            }
        };
    }

    return {
        requireTenantPermission
    };
}

module.exports = {
    createTenantMiddleware
};