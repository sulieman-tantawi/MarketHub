function createAuthorization(userRepository) {

    if (
        !userRepository ||
        typeof userRepository.findById !== 'function'
    ) {
        throw new Error('Invalid user repository');
    }

    async function requireActiveAccount(req, res, next) {

        if (!req.user?.id) {
            return res.status(401).json({
                message: 'Authentication required'
            });
        }

        try {
            const account = await userRepository.findById(
                req.user.id
            );

            if (!account) {
                return res.status(401).json({
                    message: 'Account not found'
                });
            }

            if (account.isActive !== true) {
                return res.status(403).json({
                    message: 'Account is unavailable'
                });
            }

            req.account = {
                id: String(account.id),
                role: account.role,
                isActive: account.isActive
            };

            return next();

        } catch (error) {
            console.error('Account authorization failed');

            return res.status(500).json({
                message: 'Internal server error'
            });
        }
    }

    function requireRoles(...allowedRoles) {

        return function (req, res, next) {

            if (!req.account) {
                return res.status(401).json({
                    message: 'Account verification required'
                });
            }

            if (
                req.account.isActive !== true ||
                !allowedRoles.includes(req.account.role)
            ) {
                return res.status(403).json({
                    message: 'Insufficient permissions'
                });
            }

            return next();
        };
    }

    return {
        requireActiveAccount,
        requireRoles
    };
}

module.exports = {
    createAuthorization
};