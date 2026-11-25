const {
    validateProfileUpdate
} = require('../utils/profile.validation');

class ProfileError extends Error {
    constructor(message, statusCode = 400) {
        super(message);
        this.name = 'ProfileError';
        this.statusCode = statusCode;
    }
}

function createProfileService(userRepository) {

    if (
        !userRepository ||
        typeof userRepository.findById !== 'function' ||
        typeof userRepository.updateProfile !== 'function'
    ) {
        throw new Error('Invalid profile repository');
    }

    function publicProfile(user) {
        return {
            id: user.id,
            fullName: user.fullName,
            email: user.email,
            role: user.role
        };
    }

    async function requireCustomer(userId) {

        if (!userId) {
            throw new ProfileError(
                'Authentication required',
                401
            );
        }

        const user = await userRepository.findById(userId);

        if (!user) {
            throw new ProfileError(
                'User not found',
                404
            );
        }

        if (user.isActive !== true) {
            throw new ProfileError(
                'Account is unavailable',
                403
            );
        }

        if (user.role !== 'customer') {
            throw new ProfileError(
                'Customer access required',
                403
            );
        }

        return user;
    }

    async function getProfile(userId) {

        const user = await requireCustomer(userId);

        return {
            user: publicProfile(user)
        };
    }

    async function updateProfile(userId, body) {

        await requireCustomer(userId);

        const data = validateProfileUpdate(body);

        const updatedUser =
            await userRepository.updateProfile(
                userId,
                data
            );

        if (!updatedUser) {
            throw new ProfileError(
                'Profile could not be updated',
                409
            );
        }

        return {
            message: 'Profile updated successfully',
            user: publicProfile(updatedUser)
        };
    }

    return {
        getProfile,
        updateProfile
    };
}

module.exports = {
    ProfileError,
    createProfileService
};