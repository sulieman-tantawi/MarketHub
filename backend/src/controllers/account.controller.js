const {
    AccountError
} = require('../services/account.service');

const {
    ValidationError
} = require('../utils/auth.validation');

function createAccountController(accountService) {

    function handleError(error, res) {

        if (
            error instanceof AccountError ||
            error instanceof ValidationError
        ) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        console.error('Account operation failed');

        return res.status(500).json({
            message: 'Internal server error'
        });
    }

    async function getMyAccount(req, res) {

        try {
            const result =
                await accountService.getMyAccount(
                    req.user.id
                );

            return res.status(200).json(result);

        } catch (error) {
            return handleError(error, res);
        }
    }

    async function getAccount(req, res) {

        try {
            const result =
                await accountService.getAccount(
                    req.user.id,
                    req.params.userId
                );

            return res.status(200).json(result);

        } catch (error) {
            return handleError(error, res);
        }
    }

    async function updateRole(req, res) {

        try {
            const result =
                await accountService.updateRole(
                    req.user.id,
                    req.params.userId,
                    req.body
                );

            return res.status(200).json(result);

        } catch (error) {
            return handleError(error, res);
        }
    }

    async function updateStatus(req, res) {

        try {
            const result =
                await accountService.updateStatus(
                    req.user.id,
                    req.params.userId,
                    req.body
                );

            return res.status(200).json(result);

        } catch (error) {
            return handleError(error, res);
        }
    }

    return {
        getMyAccount,
        getAccount,
        updateRole,
        updateStatus
    };
}

module.exports = {
    createAccountController
};