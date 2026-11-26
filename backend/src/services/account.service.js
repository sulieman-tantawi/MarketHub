const {
    validateAccountId,
    validateRoleUpdate,
    validateStatusUpdate
} = require('../utils/account.validation');

class AccountError extends Error {

    constructor(message, statusCode = 400) {
        super(message);
        this.name = 'AccountError';
        this.statusCode = statusCode;
    }
}

function createAccountService(
    userRepository,
    {
        administratorRoles = [],
        manageableRoles = []
    } = {}
) {

    if (
        !userRepository ||
        typeof userRepository.findById !== 'function' ||
        typeof userRepository.updateManagedAccount !== 'function'
    ) {
        throw new Error('Invalid account repository');
    }

    if (
        !Array.isArray(administratorRoles) ||
        !Array.isArray(manageableRoles) ||
        administratorRoles.length === 0 ||
        manageableRoles.length === 0
    ) {
        throw new Error('Account role policy is required');
    }

    if (
        manageableRoles.some(role =>
            administratorRoles.includes(role)
        )
    ) {
        throw new Error('Administrative roles cannot be managed here');
    }

    const admins = [...administratorRoles];
    const roles = [...manageableRoles];

    function publicAccount(account) {

        return {
            id: String(account.id),
            fullName: account.fullName,
            email: account.email,
            role: account.role,
            isActive: account.isActive
        };
    }

    async function requireAdministrator(actorId) {

        if (!actorId) {
            throw new AccountError(
                'Authentication required',
                401
            );
        }

        const actor = await userRepository.findById(
            validateAccountId(actorId)
        );

        if (
            !actor ||
            actor.isActive !== true ||
            !admins.includes(actor.role)
        ) {
            throw new AccountError(
                'Insufficient permissions',
                403
            );
        }

        return actor;
    }

    async function requireManagedAccount(
        actorId,
        targetId
    ) {

        const actor = await requireAdministrator(actorId);

        const id = validateAccountId(targetId);

        if (String(actor.id) === id) {
            throw new AccountError(
                'Cannot manage your own administrative account',
                403
            );
        }

        const target = await userRepository.findById(id);

        if (!target) {
            throw new AccountError(
                'Account not found',
                404
            );
        }

        if (!roles.includes(target.role)) {
            throw new AccountError(
                'This account cannot be managed',
                403
            );
        }

        return target;
    }

    async function getMyAccount(userId) {

        if (!userId) {
            throw new AccountError(
                'Authentication required',
                401
            );
        }

        const account = await userRepository.findById(
            validateAccountId(userId)
        );

        if (!account) {
            throw new AccountError(
                'Account not found',
                404
            );
        }

        if (account.isActive !== true) {
            throw new AccountError(
                'Account is unavailable',
                403
            );
        }

        return {
            account: publicAccount(account)
        };
    }

    async function getAccount(actorId, targetId) {

        const target = await requireManagedAccount(
            actorId,
            targetId
        );

        return {
            account: publicAccount(target)
        };
    }

    async function updateRole(actorId, targetId, body) {

        const target = await requireManagedAccount(
            actorId,
            targetId
        );

        const data = validateRoleUpdate(body, roles);

        const updated =
            await userRepository.updateManagedAccount({
                actorId: String(actorId),
                targetId: String(target.id),
                administratorRoles: admins,
                manageableRoles: roles,
                changes: data
            });

        if (!updated) {
            throw new AccountError(
                'Account update rejected',
                409
            );
        }

        return {
            message: 'Account role updated successfully',
            account: publicAccount(updated)
        };
    }

    async function updateStatus(actorId, targetId, body) {

        const target = await requireManagedAccount(
            actorId,
            targetId
        );

        const data = validateStatusUpdate(body);

        const updated =
            await userRepository.updateManagedAccount({
                actorId: String(actorId),
                targetId: String(target.id),
                administratorRoles: admins,
                manageableRoles: roles,
                changes: data
            });

        if (!updated) {
            throw new AccountError(
                'Account update rejected',
                409
            );
        }

        return {
            message: 'Account status updated successfully',
            account: publicAccount(updated)
        };
    }

    return {
        getMyAccount,
        getAccount,
        updateRole,
        updateStatus
    };
}

module.exports = {
    AccountError,
    createAccountService
};