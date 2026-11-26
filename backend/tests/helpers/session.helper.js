const {
    createSessionService
} = require('../../src/services/session.service');

const {
    generateToken
} = require('../../src/utils/token');

function createTestSessionHelper() {

    const sessions = new Map();

    const sessionRepository = {

        async createSession(sessionId, userId, ttl) {

            if (sessions.has(sessionId)) {
                return false;
            }

            sessions.set(sessionId, {
                userId: String(userId),
                expiresAt: Date.now() + ttl * 1000
            });

            return true;
        },

        async findSession(sessionId) {

            const session = sessions.get(sessionId);

            if (!session) {
                return null;
            }

            if (Date.now() >= session.expiresAt) {

                sessions.delete(sessionId);

                return null;
            }

            return session;
        },

        async deleteSession(sessionId) {

            return sessions.delete(sessionId)
                ? 1
                : 0;
        }
    };

    const sessionService = createSessionService(
        sessionRepository
    );

    async function createTestToken(userId) {

        const session =
            await sessionService.createSession(userId);

        return generateToken(
            userId,
            session.sessionId,
            session.expiresIn
        );
    }

    return {
        sessionService,
        createTestToken
    };
}

module.exports = {
    createTestSessionHelper
};