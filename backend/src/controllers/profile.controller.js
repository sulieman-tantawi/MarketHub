const {
    ProfileError
} = require('../services/profile.service');

const {
    ValidationError
} = require('../utils/auth.validation');

function createProfileController(profileService) {

    if (
        !profileService ||
        typeof profileService.getProfile !== 'function' ||
        typeof profileService.updateProfile !== 'function'
    ) {
        throw new Error('Invalid profile service');
    }

    function handleError(error, res) {

        if (
            error instanceof ProfileError ||
            error instanceof ValidationError
        ) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        console.error('Profile operation failed');

        return res.status(500).json({
            message: 'Internal server error'
        });
    }

    async function getProfile(req, res) {

        try {
            const result =
                await profileService.getProfile(
                    req.user?.id
                );

            return res.status(200).json(result);

        } catch (error) {
            return handleError(error, res);
        }
    }

    async function updateProfile(req, res) {

        try {
            const result =
                await profileService.updateProfile(
                    req.user?.id,
                    req.body
                );

            return res.status(200).json(result);

        } catch (error) {
            return handleError(error, res);
        }
    }

    return {
        getProfile,
        updateProfile
    };
}

module.exports = {
    createProfileController
};