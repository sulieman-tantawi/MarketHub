const express = require('express');

const {
    authenticate
} = require('../middleware/auth.middleware');

const {
    createAccountController
} = require('../controllers/account.controller');

function createAccountRouter(
    accountService,
    authorization,
    administratorRoles
) {

    if (
        !Array.isArray(administratorRoles) ||
        administratorRoles.length === 0
    ) {
        throw new Error('Administrator roles are required');
    }

    const router = express.Router();

    const controller =
        createAccountController(accountService);

    const requireAdmin =
        authorization.requireRoles(
            ...administratorRoles
        );

    router.use(
        authenticate,
        authorization.requireActiveAccount
    );

    router.get(
        '/me',
        controller.getMyAccount
    );

    router.get(
        '/:userId',
        requireAdmin,
        controller.getAccount
    );

    router.patch(
        '/:userId/role',
        requireAdmin,
        controller.updateRole
    );

    router.patch(
        '/:userId/status',
        requireAdmin,
        controller.updateStatus
    );

    return router;
}

module.exports = {
    createAccountRouter
};