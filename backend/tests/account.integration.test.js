const express = require('express');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const crypto = require('node:crypto');



const {
    createAuthorization
} = require('../src/middleware/authorization.middleware');

const {
    createAccountService
} = require('../src/services/account.service');

const {
    createAccountRouter
} = require('../src/routes/account.routes');

process.env.JWT_SECRET =
    crypto.randomBytes(64).toString('hex');

test('Account and Role Management integration', async (t) => {

    const users = [
        {
            id: '1',
            fullName: 'Test Administrator',
            email: 'admin@example.com',
            role: 'admin',
            isActive: true,
            passwordHash: 'hidden'
        },
        {
            id: '2',
            fullName: 'Test Customer',
            email: 'customer@example.com',
            role: 'customer',
            isActive: true,
            passwordHash: 'hidden'
        },
        {
            id: '3',
            fullName: 'Inactive Customer',
            email: 'inactive@example.com',
            role: 'customer',
            isActive: false,
            passwordHash: 'hidden'
        },
        {
            id: '4',
            fullName: 'Second Administrator',
            email: 'admin2@example.com',
            role: 'admin',
            isActive: true,
            passwordHash: 'hidden'
        },
        {
            id: '5',
            fullName: 'Inactive Administrator',
            email: 'inactiveadmin@example.com',
            role: 'admin',
            isActive: false,
            passwordHash: 'hidden'
        }
    ];

    const repository = {

        async findById(id) {

            return users.find(
                user => user.id === String(id)
            );
        },

        async updateManagedAccount({
            actorId,
            targetId,
            administratorRoles,
            manageableRoles,
            changes
        }) {

            const actor = users.find(
                user => user.id === actorId
            );

            const target = users.find(
                user => user.id === targetId
            );

            if (
                !actor ||
                !target ||
                actor.id === target.id ||
                actor.isActive !== true ||
                !administratorRoles.includes(actor.role) ||
                !manageableRoles.includes(target.role)
            ) {
                return null;
            }

            if (
                changes.role !== undefined &&
                !manageableRoles.includes(changes.role)
            ) {
                return null;
            }

            Object.assign(target, changes);

            return target;
        }
    };

    const administratorRoles = ['admin'];

    const manageableRoles = [
        'customer',
        'staff'
    ];

    const authorization =
        createAuthorization(repository);

    const accountService =
        createAccountService(repository, {
            administratorRoles,
            manageableRoles
        });

    const app = express();
    const { sessionService, createTestToken } = require('./helpers/session.helper').createTestSessionHelper();
    app.locals.sessionService = sessionService;

    app.use(express.json());

    app.use(
        '/api/accounts',
        createAccountRouter(
            accountService,
            authorization,
            administratorRoles
        )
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

    const adminToken = await createTestToken('1');
    const customerToken = await createTestToken('2');
    const inactiveToken = await createTestToken('3');
    const inactiveAdminToken = await createTestToken('5');

    async function request(
        method,
        path,
        body,
        token = adminToken
    ) {

        const headers = {
            'Content-Type': 'application/json'
        };

        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }

        const response = await fetch(
            baseUrl + '/api/accounts' + path,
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

    await t.test('Get own account', async () => {

        const result = await request(
            'GET', '/me', undefined, customerToken
        );

        assert.equal(result.status, 200);
        assert.equal(result.data.account.id, '2');
        assert.equal(result.data.account.role, 'customer');
    });

    await t.test('Hide sensitive account data', async () => {

        const result = await request('GET', '/2');

        assert.equal(result.status, 200);
        assert.equal(
            result.data.account.passwordHash,
            undefined
        );
    });

    await t.test('Reject missing token', async () => {

        const result = await request(
            'GET', '/me', undefined, null
        );

        assert.equal(result.status, 401);
    });

    await t.test('Reject invalid token', async () => {

        const result = await request(
            'GET', '/me', undefined, 'invalid-token'
        );

        assert.equal(result.status, 401);
    });

    await t.test('Reject unknown account', async () => {

        const result = await request(
            'GET', '/me', undefined, await createTestToken('999')
        );

        assert.equal(result.status, 401);
    });

    await t.test('Reject inactive account', async () => {

        const result = await request(
            'GET', '/me', undefined, inactiveToken
        );

        assert.equal(result.status, 403);
    });

    await t.test('Reject inactive administrator', async () => {

        const result = await request(
            'GET', '/2', undefined, inactiveAdminToken
        );

        assert.equal(result.status, 403);
    });

    await t.test('Reject customer reading another account', async () => {

        const result = await request(
            'GET', '/3', undefined, customerToken
        );

        assert.equal(result.status, 403);
    });

    await t.test('Reject customer privilege escalation', async () => {

        const result = await request(
            'PATCH',
            '/2/role',
            { role: 'admin' },
            customerToken
        );

        assert.equal(result.status, 403);
    });

    await t.test('Reject customer disabling another account', async () => {

        const result = await request(
            'PATCH',
            '/3/status',
            { isActive: false },
            customerToken
        );

        assert.equal(result.status, 403);
    });

    await t.test('Administrator can read managed account', async () => {

        const result = await request('GET', '/2');

        assert.equal(result.status, 200);
        assert.equal(result.data.account.id, '2');
    });

    await t.test('Reject invalid account ID', async () => {

        const result = await request('GET', '/invalid');

        assert.equal(result.status, 400);
    });

    await t.test('Reject nonexistent target account', async () => {

        const result = await request('GET', '/999');

        assert.equal(result.status, 404);
    });

    await t.test('Reject administrator self modification', async () => {

        const result = await request(
            'PATCH',
            '/1/status',
            { isActive: false }
        );

        assert.equal(result.status, 403);
    });

    await t.test('Reject modifying another administrator', async () => {

        const result = await request(
            'PATCH',
            '/4/status',
            { isActive: false }
        );

        assert.equal(result.status, 403);
    });

    await t.test('Reject assigning administrative role', async () => {

        const result = await request(
            'PATCH',
            '/2/role',
            { role: 'admin' }
        );

        assert.equal(result.status, 400);
    });

    await t.test('Reject unsupported role', async () => {

        const result = await request(
            'PATCH',
            '/2/role',
            { role: 'unknown' }
        );

        assert.equal(result.status, 400);
    });

    await t.test('Reject additional sensitive fields', async () => {

        const result = await request(
            'PATCH',
            '/2/role',
            {
                role: 'staff',
                passwordHash: 'malicious'
            }
        );

        assert.equal(result.status, 400);
    });

    await t.test('Update permitted account role', async () => {

        const result = await request(
            'PATCH',
            '/2/role',
            { role: 'staff' }
        );

        assert.equal(result.status, 200);
        assert.equal(result.data.account.role, 'staff');
    });

    await t.test('Read updated role using existing token', async () => {

        const result = await request(
            'GET', '/me', undefined, customerToken
        );

        assert.equal(result.status, 200);
        assert.equal(result.data.account.role, 'staff');
    });

    await t.test('Reject invalid account status', async () => {

        const result = await request(
            'PATCH',
            '/2/status',
            { isActive: 'false' }
        );

        assert.equal(result.status, 400);
    });

    await t.test('Deactivate account', async () => {

        const result = await request(
            'PATCH',
            '/2/status',
            { isActive: false }
        );

        assert.equal(result.status, 200);
        assert.equal(result.data.account.isActive, false);
    });

    await t.test('Reject disabled account with existing token', async () => {

        const result = await request(
            'GET', '/me', undefined, customerToken
        );

        assert.equal(result.status, 403);
    });

    await t.test('Reactivate account', async () => {

        const result = await request(
            'PATCH',
            '/2/status',
            { isActive: true }
        );

        assert.equal(result.status, 200);
        assert.equal(result.data.account.isActive, true);
    });

    await t.test('Restore permitted customer role', async () => {

        const result = await request(
            'PATCH',
            '/2/role',
            { role: 'customer' }
        );

        assert.equal(result.status, 200);
        assert.equal(result.data.account.role, 'customer');
    });

    await t.test('Confirm restored account access', async () => {

        const result = await request(
            'GET', '/me', undefined, customerToken
        );

        assert.equal(result.status, 200);
        assert.equal(result.data.account.isActive, true);
        assert.equal(result.data.account.role, 'customer');
    });
});