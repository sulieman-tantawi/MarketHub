const express = require('express');

const {
    authenticate
} = require('../middleware/auth.middleware');

const {
    createProfileController
} = require('../controllers/profile.controller');

function createProfileRouter(profileService) {

    const router = express.Router();

    const controller =
        createProfileController(profileService);

    router.get(
        '/me',
        authenticate,
        controller.getProfile
    );

    router.patch(
        '/me',
        authenticate,
        controller.updateProfile
    );

    return router;
}

module.exports = {
    createProfileRouter
};