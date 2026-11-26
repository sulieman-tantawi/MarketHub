const crypto = require('node:crypto');

class SessionError extends Error {

    constructor(message, statusCode = 401) {

        super(message);

        this.name = 'SessionError';

        this.statusCode = statusCode;
    }
}

function createSessionService(
    sessionRepository,
    {
        ttl = 3600
    } = {}
) {

    if (
        !sessionRepository ||
        typeof sessionRepository.createSession !== 'function' ||
        typeof sessionRepository.findSession !== 'function' ||
        typeof sessionRepository.deleteSession !== 'function'
    ) {
        throw new Error('Invalid session repository');
    }

    if (
        !Number.isInteger(ttl) ||
        ttl < 1 ||
        ttl > 3600
    ) {
        throw new Error('Invalid session TTL');
    }

    function isValidSessionId(sessionId) {

        return (
            typeof sessionId === 'string' &&
            /^[a-f0-9]{64}$/.test(sessionId)
        );
    }

    async function createSession(userId) {

        if (
            userId === undefined ||
            userId === null ||
            !String(userId).trim()
        ) {
            throw new SessionError(
                'User ID is required',
                400
            );
        }

        const sessionId = crypto
            .randomBytes(32)
            .toString('hex');

        const created =
            await sessionRepository.createSession(
                sessionId,
                String(userId),
                ttl
            );

        if (!created) {
            throw new SessionError(
                'Unable to create session',
                503
            );
        }

        return {
            sessionId,
            expiresIn: ttl
        };
    }

    async function validateSession(
        sessionId,
        userId
    ) {

        if (!isValidSessionId(sessionId)) {
            throw new SessionError(
                'Invalid session'
            );
        }

        const session =
            await sessionRepository.findSession(
                sessionId
            );

        if (
            !session ||
            session.userId !== String(userId)
        ) {
            throw new SessionError(
                'Session expired or revoked'
            );
        }

        return true;
    }

    async function revokeSession(
        sessionId,
        userId
    ) {

        await validateSession(
            sessionId,
            userId
        );

        await sessionRepository.deleteSession(
            sessionId
        );

        return {
            message: 'Logout successful'
        };
    }

    return {
        createSession,
        validateSession,
        revokeSession
    };
}

module.exports = {
    SessionError,
    createSessionService
};