const express = require('express');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const crypto = require('node:crypto');



const {
    createProfileService
} = require('../src/services/profile.service');

const {
    createProfileRouter
} = require('../src/routes/profile.routes');

process.env.JWT_SECRET =
    crypto.randomBytes(64).toString('hex');

test('Customer Profile API integration', async (t) => {

    const users = [
        {
            id: '1',
            fullName: 'Test Customer',
            email: 'customer@example.com',
            role: 'customer',
            isActive: true,
            passwordHash: 'hidden-password-hash'
        },
        {
            id: '2',
            fullName: 'Second Customer',
            email: 'second@example.com',
            role: 'customer',
            isActive: true
        },
        {
            id: '3',
            fullName: 'Inactive Customer',
            email: 'inactive@example.com',
            role: 'customer',
            isActive: false
        },
        {
            id: '4',
            fullName: 'Admin User',
            email: 'admin@example.com',
            role: 'admin',
            isActive: true
        }
    ];

    const repository = {

        async findById(id) {
            return users.find(
                user => user.id === String(id)
            );
        },

        async updateProfile(id, data) {

            const user = users.find(
                user => user.id === String(id)
            );

            if (
                !user ||
                !user.isActive ||
                user.role !== 'customer'
            ) {
                return null;
            }

            user.fullName = data.fullName;

            return user;
        }
    };

    const app = express();
    const { sessionService, createTestToken } = require('./helpers/session.helper').createTestSessionHelper();
    app.locals.sessionService = sessionService;

    app.use(express.json());

    const profileService =
        createProfileService(repository);

    app.use(
        '/api/profile',
        createProfileRouter(profileService)
    );

    const server = app.listen(0, '127.0.0.1');

    t.after(() => new Promise(resolve => {
        server.close(resolve);
    }));

    await new Promise((resolve, reject) => {
        server.once('listening', resolve);
        server.once('error', reject);
    });

    const baseUrl =
        `http://127.0.0.1:${server.address().port}`;

    const token = await createTestToken('1');

    async function request(
        method,
        authToken,
        body
    ) {

        const headers = {
            'Content-Type': 'application/json'
        };

        if (authToken) {
            headers.Authorization =
                `Bearer ${authToken}`;
        }

        const response = await fetch(
            baseUrl + '/api/profile/me',
            {
                method,
                headers,
                ...(body !== undefined
                    ? { body: JSON.stringify(body) }
                    : {})
            }
        );

        return {
            status: response.status,
            data: await response.json()
        };
    }

    await t.test('Get customer profile', async () => {

        const result = await request('GET', token);

        assert.equal(result.status, 200);
        assert.equal(result.data.user.id, '1');
        assert.equal(
            result.data.user.fullName,
            'Test Customer'
        );
    });

    await t.test('Hide sensitive data', async () => {

        const result = await request('GET', token);

        assert.equal(result.status, 200);
        assert.equal(
            result.data.user.passwordHash,
            undefined
        );
    });

    await t.test('Update customer profile', async () => {

        const result = await request(
            'PATCH',
            token,
            { fullName: 'Updated Customer' }
        );

        assert.equal(result.status, 200);
        assert.equal(
            result.data.user.fullName,
            'Updated Customer'
        );

        assert.equal(
            users[0].fullName,
            'Updated Customer'
        );
    });

    await t.test('Reject invalid name', async () => {

        const result = await request(
            'PATCH',
            token,
            { fullName: 'A' }
        );

        assert.equal(result.status, 400);
    });

    await t.test('Reject role modification', async () => {

        const result = await request(
            'PATCH',
            token,
            {
                fullName: 'Test Customer',
                role: 'admin'
            }
        );

        assert.equal(result.status, 400);
        assert.equal(users[0].role, 'customer');
    });

    await t.test('Reject other user modification', async () => {

        const result = await request(
            'PATCH',
            token,
            {
                id: '2',
                fullName: 'Unauthorized Update'
            }
        );

        assert.equal(result.status, 400);

        assert.equal(
            users[1].fullName,
            'Second Customer'
        );
    });

    await t.test('Reject email modification', async () => {

        const result = await request(
            'PATCH',
            token,
            {
                fullName: 'Test Customer',
                email: 'changed@example.com'
            }
        );

        assert.equal(result.status, 400);

        assert.equal(
            users[0].email,
            'customer@example.com'
        );
    });

    await t.test('Reject missing token', async () => {

        const result = await request('GET');

        assert.equal(result.status, 401);
    });

    await t.test('Reject invalid token', async () => {

        const result = await request(
            'GET',
            'invalid-token'
        );

        assert.equal(result.status, 401);
    });

    await t.test('Reject inactive account', async () => {

        const result = await request(
            'GET',
            await createTestToken('3')
        );

        assert.equal(result.status, 403);
    });

    await t.test('Reject non-customer role', async () => {

        const result = await request(
            'GET',
            await createTestToken('4')
        );

        assert.equal(result.status, 403);
    });

    await t.test('Reject unknown user', async () => {

        const result = await request(
            'GET',
            await createTestToken('999')
        );

        assert.equal(result.status, 404);
    });

    await t.test('Confirm profile update', async () => {

        const result = await request('GET', token);

        assert.equal(result.status, 200);

        assert.equal(
            result.data.user.fullName,
            'Updated Customer'
        );
    });
});