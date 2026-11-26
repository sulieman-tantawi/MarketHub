const {
    hashPassword,
    comparePassword
} = require('../utils/password');

const {
    generateToken
} = require('../utils/token');

const {
    validateRegister,
    validateLogin
} = require('../utils/auth.validation');

class AuthError extends Error {

    constructor(message, statusCode = 401) {

        super(message);

        this.name = 'AuthError';

        this.statusCode = statusCode;
    }
}

function createAuthService(
    userRepository,
    sessionService
) {

    if (
        !userRepository ||
        typeof userRepository.findByEmail !== 'function' ||
        typeof userRepository.createCustomer !== 'function'
    ) {
        throw new Error('Invalid user repository');
    }

    if (
        !sessionService ||
        typeof sessionService.createSession !== 'function' ||
        typeof sessionService.revokeSession !== 'function'
    ) {
        throw new Error('Invalid session service');
    }

    function publicUser(user) {

        return {
            id: user.id,
            fullName: user.fullName,
            email: user.email,
            role: user.role
        };
    }

    async function register(body) {

        const data = validateRegister(body);

        const existingUser =
            await userRepository.findByEmail(
                data.email
            );

        if (existingUser) {

            throw new AuthError(
                'Email is already registered',
                409
            );
        }

        const passwordHash =
            await hashPassword(data.password);

        const user =
            await userRepository.createCustomer({
                fullName: data.fullName,
                email: data.email,
                passwordHash
            });

        return {
            message: 'Registration successful',
            user: publicUser(user)
        };
    }

    async function login(body) {

        const data = validateLogin(body);

        const user =
            await userRepository.findByEmail(
                data.email
            );

        if (!user) {

            throw new AuthError(
                'Invalid email or password'
            );
        }

        const passwordMatches =
            await comparePassword(
                data.password,
                user.passwordHash
            );

        if (!passwordMatches) {

            throw new AuthError(
                'Invalid email or password'
            );
        }

        if (user.isActive !== true) {

            throw new AuthError(
                'Account is unavailable',
                403
            );
        }

        let session;

        try {

            session =
                await sessionService.createSession(
                    user.id
                );

        } catch (error) {

            throw new AuthError(
                'Unable to create login session',
                503
            );
        }

        let token;

        try {

            token = generateToken(
                user.id,
                session.sessionId,
                session.expiresIn
            );

        } catch (error) {

            try {

                await sessionService.revokeSession(
                    session.sessionId,
                    user.id
                );

            } catch (cleanupError) {

                console.error(
                    'Session cleanup failed'
                );
            }

            throw error;
        }

        return {
            message: 'Login successful',
            token,
            expiresIn: session.expiresIn,
            user: publicUser(user)
        };
    }

    async function logout(userId, sessionId) {

        return sessionService.revokeSession(
            sessionId,
            userId
        );
    }

    return {
        register,
        login,
        logout
    };
}

module.exports = {
    AuthError,
    createAuthService
};