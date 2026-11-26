const {
    AuthError
} = require('../services/auth.service');

const {
    SessionError
} = require('../services/session.service');

const {
    ValidationError
} = require('../utils/auth.validation');

function createAuthController(authService) {

    if (
        !authService ||
        typeof authService.register !== 'function' ||
        typeof authService.login !== 'function' ||
        typeof authService.logout !== 'function'
    ) {
        throw new Error(
            'Invalid authentication service'
        );
    }

    function handleError(error, res) {

        if (
            error instanceof AuthError ||
            error instanceof ValidationError ||
            error instanceof SessionError
        ) {
            return res.status(
                error.statusCode
            ).json({
                message: error.message
            });
        }

        console.error(
            'Authentication operation failed'
        );

        return res.status(500).json({
            message: 'Internal server error'
        });
    }

    async function register(req, res) {

        try {

            const result =
                await authService.register(req.body);

            return res.status(201).json(result);

        } catch (error) {

            return handleError(error, res);
        }
    }

    async function login(req, res) {

        try {

            const result =
                await authService.login(req.body);

            res.set('Cache-Control', 'no-store');

            return res.status(200).json(result);

        } catch (error) {

            return handleError(error, res);
        }
    }

    async function logout(req, res) {

        try {

            const result =
                await authService.logout(
                    req.user.id,
                    req.user.sessionId
                );

            return res.status(200).json(result);

        } catch (error) {

            return handleError(error, res);
        }
    }

    return {
        register,
        login,
        logout
    };
}

module.exports = {
    createAuthController
};