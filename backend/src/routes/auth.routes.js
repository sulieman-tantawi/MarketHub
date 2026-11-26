const express = require('express');

const {
    createAuthController
} = require('../controllers/auth.controller');

const {
    authenticate
} = require('../middleware/auth.middleware');

function createAuthRouter(authService) {

    const router = express.Router();

    const controller =
        createAuthController(authService);

    router.post(
        '/register',
        controller.register
    );

    router.post(
        '/login',
        controller.login
    );

    router.post(
        '/logout',
        authenticate,
        controller.logout
    );

    return router;
}

module.exports = {
    createAuthRouter
};