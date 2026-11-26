const express = require('express');

const assert = require('node:assert/strict');

const { test } = require('node:test');

const crypto = require('node:crypto');

const {
    createRedisClient
} = require('../src/config/redis');

const {
    createSessionRepository
} = require('../src/repositories/session.repository');

const {
    createSessionService
} = require('../src/services/session.service');

const {
    createAuthService
} = require('../src/services/auth.service');

const {
    createAuthRouter
} = require('../src/routes/auth.routes');

const {
    authenticate
} = require('../src/middleware/auth.middleware');

const {
    hashPassword
} = require('../src/utils/password');

const {
    generateToken,
    verifyToken
} = require('../src/utils/token');

process.env.JWT_SECRET =
    crypto.randomBytes(64).toString('hex');

test('Session Management integration', async (t) => {

    const redisClient = createRedisClient(
        'redis://127.0.0.1:6379'
    );

    await redisClient.connect();

    const prefix =
        `markethub:test:session:${crypto.randomUUID()}`;

    const sessionRepository =
        createSessionRepository(
            redisClient,
            { prefix }
        );

    const sessionService =
        createSessionService(
            sessionRepository,
            { ttl: 60 }
        );

    const createdSessions = new Set();

    const trackedSessionService = {

        ...sessionService,

        async createSession(userId) {

            const session =
                await sessionService.createSession(
                    userId
                );

            createdSessions.add(
                session.sessionId
            );

            return session;
        }
    };

    t.after(async () => {

        try {

            for (const sessionId of createdSessions) {

                await sessionRepository.deleteSession(
                    sessionId
                );
            }

        } finally {

            await redisClient.quit();
        }
    });

    const password = 'TestPassword123!';

    const user = {
        id: '1',
        fullName: 'Test Customer',
        email: 'customer@example.com',
        role: 'customer',
        isActive: true,
        passwordHash: await hashPassword(password)
    };

    const userRepository = {

        async findByEmail(email) {

            return email === user.email
                ? user
                : null;
        },

        async createCustomer() {

            throw new Error(
                'Not required for session tests'
            );
        }
    };

    const authService =
        createAuthService(
            userRepository,
            trackedSessionService
        );

    const app = express();

    app.use(express.json());

    app.locals.sessionService =
        trackedSessionService;

    app.use(
        '/api/auth',
        createAuthRouter(authService)
    );

    app.get(
        '/api/test/protected',

        authenticate,

        (req, res) => {

            return res.status(200).json({
                userId: req.user.id
            });
        }
    );

    const server = app.listen(
        0,
        '127.0.0.1'
    );

    t.after(() => new Promise(resolve => {

        server.close(resolve);
    }));

    await new Promise((resolve, reject) => {

        server.once('listening', resolve);

        server.once('error', reject);
    });

    const baseUrl =
        `http://127.0.0.1:${server.address().port}`;

    async function request(
        method,
        path,
        body,
        token
    ) {

        const headers = {
            'Content-Type': 'application/json'
        };

        if (token) {

            headers.Authorization =
                `Bearer ${token}`;
        }

        const response = await fetch(
            baseUrl + path,
            {
                method,
                headers,

                ...(body !== undefined
                    ? {
                        body: JSON.stringify(body)
                    }
                    : {})
            }
        );

        return {
            status: response.status,
            data: await response.json()
        };
    }

    async function login() {

        return request(
            'POST',
            '/api/auth/login',
            {
                email: user.email,
                password
            }
        );
    }

    async function protectedRequest(token) {

        return request(
            'GET',
            '/api/test/protected',
            undefined,
            token
        );
    }

    async function logout(token) {

        return request(
            'POST',
            '/api/auth/logout',
            undefined,
            token
        );
    }

    let tokenA;

    let tokenB;

    let sessionA;

    let sessionB;

    await t.test(
        'Login creates a session',
        async () => {

            const result = await login();

            assert.equal(result.status, 200);

            assert.equal(
                typeof result.data.token,
                'string'
            );

            tokenA = result.data.token;

            sessionA = verifyToken(tokenA).sid;

            assert.match(
                sessionA,
                /^[a-f0-9]{64}$/
            );

            assert.equal(
                result.data.expiresIn,
                60
            );
        }
    );

    await t.test(
        'Session exists in real Redis',
        async () => {

            const session =
                await sessionRepository.findSession(
                    sessionA
                );

            assert.ok(session);

            assert.equal(
                session.userId,
                '1'
            );
        }
    );

    await t.test(
        'Session has expiration TTL',
        async () => {

            const ttl = await redisClient.ttl(
                sessionRepository.getKey(sessionA)
            );

            assert.ok(
                ttl > 0 && ttl <= 60
            );
        }
    );

    await t.test(
        'Allow request with active session',
        async () => {

            const result =
                await protectedRequest(tokenA);

            assert.equal(result.status, 200);

            assert.equal(
                result.data.userId,
                '1'
            );
        }
    );

    await t.test(
        'Second login creates independent session',
        async () => {

            const result = await login();

            assert.equal(result.status, 200);

            tokenB = result.data.token;

            sessionB = verifyToken(tokenB).sid;

            assert.notEqual(
                sessionA,
                sessionB
            );

            assert.notEqual(
                tokenA,
                tokenB
            );
        }
    );

    await t.test(
        'Both sessions remain active',
        async () => {

            const resultA =
                await protectedRequest(tokenA);

            const resultB =
                await protectedRequest(tokenB);

            assert.equal(resultA.status, 200);

            assert.equal(resultB.status, 200);
        }
    );

    await t.test(
        'Reject missing token',
        async () => {

            const result =
                await protectedRequest();

            assert.equal(result.status, 401);
        }
    );

    await t.test(
        'Reject invalid token',
        async () => {

            const result =
                await protectedRequest(
                    'invalid-token'
                );

            assert.equal(result.status, 401);
        }
    );

    await t.test(
        'Reject signed token with nonexistent session',
        async () => {

            const fakeSessionId =
                crypto.randomBytes(32).toString('hex');

            const fakeToken = generateToken(
                '1',
                fakeSessionId
            );

            const result =
                await protectedRequest(fakeToken);

            assert.equal(result.status, 401);
        }
    );

    await t.test(
        'Reject session belonging to another user',
        async () => {

            const wrongUserToken =
                generateToken(
                    '999',
                    sessionB
                );

            const result =
                await protectedRequest(
                    wrongUserToken
                );

            assert.equal(result.status, 401);
        }
    );

    await t.test(
        'Logout revokes current session',
        async () => {

            const result =
                await logout(tokenA);

            assert.equal(result.status, 200);

            assert.equal(
                result.data.message,
                'Logout successful'
            );
        }
    );

    await t.test(
        'Logged out session removed from Redis',
        async () => {

            const session =
                await sessionRepository.findSession(
                    sessionA
                );

            assert.equal(session, null);
        }
    );

    await t.test(
        'Reject token after logout',
        async () => {

            const result =
                await protectedRequest(tokenA);

            assert.equal(result.status, 401);
        }
    );

    await t.test(
        'Reject repeated logout with revoked token',
        async () => {

            const result =
                await logout(tokenA);

            assert.equal(result.status, 401);
        }
    );

    await t.test(
        'Logout does not revoke second session',
        async () => {

            const result =
                await protectedRequest(tokenB);

            assert.equal(result.status, 200);
        }
    );

    await t.test(
        'Reject logout without authentication',
        async () => {

            const result = await logout();

            assert.equal(result.status, 401);
        }
    );

    await t.test(
        'Session expires automatically in Redis',
        async () => {

            const shortSessionService =
                createSessionService(
                    sessionRepository,
                    { ttl: 1 }
                );

            const session =
                await shortSessionService.createSession(
                    '1'
                );

            createdSessions.add(
                session.sessionId
            );

            const token = generateToken(
                '1',
                session.sessionId,
                60
            );

            const initial =
                await protectedRequest(token);

            assert.equal(initial.status, 200);

            await new Promise(resolve =>
                setTimeout(resolve, 1500)
            );

            const storedSession =
                await sessionRepository.findSession(
                    session.sessionId
                );

            assert.equal(storedSession, null);

            const result =
                await protectedRequest(token);

            assert.equal(result.status, 401);
        }
    );

    await t.test(
        'Reject legacy JWT without session ID',
        async () => {

            const jwt = require('jsonwebtoken');

            const legacyToken = jwt.sign(
                {},
                process.env.JWT_SECRET,
                {
                    subject: '1',
                    algorithm: 'HS256',
                    expiresIn: 60,
                    issuer: 'markethub',
                    audience: 'markethub-api'
                }
            );

            const result =
                await protectedRequest(legacyToken);

            assert.equal(result.status, 401);
        }
    );

    await t.test(
        'Fail closed when session repository is unavailable',
        async () => {

            const originalService =
                app.locals.sessionService;

            app.locals.sessionService = {

                async validateSession() {

                    throw new Error(
                        'Simulated Redis failure'
                    );
                }
            };

            try {

                const result =
                    await protectedRequest(tokenB);

                assert.equal(result.status, 503);

            } finally {

                app.locals.sessionService =
                    originalService;
            }
        }
    );

    await t.test(
        'Reject access when session service is missing',
        async () => {

            const originalService =
                app.locals.sessionService;

            delete app.locals.sessionService;

            try {

                const result =
                    await protectedRequest(tokenB);

                assert.equal(result.status, 503);

            } finally {

                app.locals.sessionService =
                    originalService;
            }
        }
    );

    await t.test(
        'Confirm second session still works',
        async () => {

            const result =
                await protectedRequest(tokenB);

            assert.equal(result.status, 200);
        }
    );

    await t.test(
        'Logout second session successfully',
        async () => {

            const result =
                await logout(tokenB);

            assert.equal(result.status, 200);

            const protectedResult =
                await protectedRequest(tokenB);

            assert.equal(
                protectedResult.status,
                401
            );
        }
    );
});