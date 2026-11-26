function createSessionRepository(
    redisClient,
    {
        prefix = 'markethub:session'
    } = {}
) {

    if (!redisClient) {
        throw new Error('Redis client is required');
    }

    function getKey(sessionId) {

        if (
            typeof sessionId !== 'string' ||
            !/^[a-f0-9]{64}$/.test(sessionId)
        ) {
            throw new Error('Invalid session ID');
        }

        return `${prefix}:${sessionId}`;
    }

    async function createSession(
        sessionId,
        userId,
        ttl
    ) {

        if (
            !Number.isInteger(ttl) ||
            ttl < 1
        ) {
            throw new Error('Invalid session TTL');
        }

        const session = {
            userId: String(userId),
            createdAt: new Date().toISOString()
        };

        const result = await redisClient.set(
            getKey(sessionId),
            JSON.stringify(session),
            {
                EX: ttl,
                NX: true
            }
        );

        return result === 'OK';
    }

    async function findSession(sessionId) {

        const result = await redisClient.get(
            getKey(sessionId)
        );

        if (result === null) {
            return null;
        }

        return JSON.parse(result);
    }

    async function deleteSession(sessionId) {

        return redisClient.del(
            getKey(sessionId)
        );
    }

    return {
        getKey,
        createSession,
        findSession,
        deleteSession
    };
}

module.exports = {
    createSessionRepository
};