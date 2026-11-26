const express = require('express');

const assert = require('node:assert/strict');

const { test } = require('node:test');

const crypto = require('node:crypto');



const {
    authenticate
} = require('../src/middleware/auth.middleware');

const {
    createTenantService
} = require('../src/services/tenant.service');

const {
    createTenantMiddleware
} = require('../src/middleware/tenant.middleware');

process.env.JWT_SECRET =
    crypto.randomBytes(64).toString('hex');

test('Tenant Authorization integration', async (t) => {

    const accounts = [
        {
            id: '1',
            role: 'staff',
            isActive: true
        },
        {
            id: '2',
            role: 'staff',
            isActive: true
        },
        {
            id: '3',
            role: 'customer',
            isActive: true
        },
        {
            id: '4',
            role: 'staff',
            isActive: false
        },
        {
            id: '5',
            role: 'admin',
            isActive: true
        }
    ];

    const stores = [
        {
            id: '10',
            isActive: true
        },
        {
            id: '20',
            isActive: true
        },
        {
            id: '30',
            isActive: false
        }
    ];

    const permissions = new Map([

        [
            '1:10',
            [
                'products:read',
                'products:write',
                'orders:read'
            ]
        ],

        [
            '2:20',
            [
                'products:read',
                'products:write'
            ]
        ],

        [
            '3:10',
            ['store:shop']
        ],

        [
            '3:20',
            ['store:shop']
        ],

        [
            '4:10',
            ['products:write']
        ],

        [
            '1:30',
            ['products:write']
        ]
    ]);

    const products = [
        {
            id: '101',
            storeId: '10',
            name: 'Store A Product'
        },
        {
            id: '201',
            storeId: '20',
            name: 'Store B Product'
        }
    ];

    let repositoryFailure = false;

    const repository = {

        async findAccountById(id) {

            return accounts.find(
                account => account.id === String(id)
            );
        },

        async findStoreById(id) {

            return stores.find(
                store => store.id === String(id)
            );
        },

        async getStorePermissions(userId, storeId) {

            if (repositoryFailure) {
                throw new Error(
                    'Simulated repository failure'
                );
            }

            return permissions.get(
                `${userId}:${storeId}`
            ) || [];
        }
    };

    const tenantService =
        createTenantService(repository);

    const {
        requireTenantPermission
    } = createTenantMiddleware(tenantService);

    const app = express();
    const { sessionService, createTestToken } = require('./helpers/session.helper').createTestSessionHelper();
    app.locals.sessionService = sessionService;

    app.use(express.json());

    app.get(
        '/api/stores/:storeId/products',

        authenticate,

        requireTenantPermission('products:read'),

        (req, res) => {

            const result = products.filter(
                product =>
                    product.storeId === req.tenant.storeId
            );

            return res.status(200).json({
                tenant: req.tenant,
                products: result
            });
        }
    );

    app.patch(
        '/api/stores/:storeId/products/:productId',

        authenticate,

        requireTenantPermission('products:write'),

        (req, res) => {

            const product = products.find(
                item =>
                    item.id === req.params.productId &&
                    item.storeId === req.tenant.storeId
            );

            if (!product) {
                return res.status(404).json({
                    message: 'Product not found'
                });
            }

            if (
                typeof req.body?.name !== 'string' ||
                !req.body.name.trim()
            ) {
                return res.status(400).json({
                    message: 'Invalid product name'
                });
            }

            product.name = req.body.name.trim();

            return res.status(200).json({
                message: 'Product updated',
                product
            });
        }
    );

    app.get(
        '/api/stores/:storeId/orders',

        authenticate,

        requireTenantPermission('orders:read'),

        (req, res) => {

            return res.status(200).json({
                tenant: req.tenant
            });
        }
    );

    app.get(
        '/api/stores/:storeId/shop',

        authenticate,

        requireTenantPermission('store:shop'),

        (req, res) => {

            return res.status(200).json({
                tenant: req.tenant
            });
        }
    );

    app.get(
        '/api/test/missing-auth/:storeId',

        requireTenantPermission('products:read'),

        (req, res) => {

            return res.status(200).json({
                tenant: req.tenant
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

    const staffAToken = await createTestToken('1');

    const staffBToken = await createTestToken('2');

    const customerToken = await createTestToken('3');

    const inactiveToken = await createTestToken('4');

    const adminToken = await createTestToken('5');

    async function request(
        method,
        path,
        body,
        token = staffAToken,
        extraHeaders = {}
    ) {

        const headers = {
            'Content-Type': 'application/json',
            ...extraHeaders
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

    await t.test(
        'Allow staff to access assigned store',
        async () => {

            const result = await request(
                'GET',
                '/api/stores/10/products'
            );

            assert.equal(result.status, 200);

            assert.equal(
                result.data.tenant.storeId,
                '10'
            );

            assert.equal(
                result.data.tenant.userId,
                '1'
            );
        }
    );

    await t.test(
        'Return only products belonging to authorized tenant',
        async () => {

            const result = await request(
                'GET',
                '/api/stores/10/products'
            );

            assert.equal(result.status, 200);

            assert.equal(
                result.data.products.length,
                1
            );

            assert.equal(
                result.data.products[0].storeId,
                '10'
            );
        }
    );

    await t.test(
        'Reject staff accessing another store',
        async () => {

            const result = await request(
                'GET',
                '/api/stores/20/products'
            );

            assert.equal(result.status, 403);
        }
    );

    await t.test(
        'Allow second staff in assigned store',
        async () => {

            const result = await request(
                'GET',
                '/api/stores/20/products',
                undefined,
                staffBToken
            );

            assert.equal(result.status, 200);

            assert.equal(
                result.data.tenant.storeId,
                '20'
            );
        }
    );

    await t.test(
        'Reject reverse cross-tenant access',
        async () => {

            const result = await request(
                'GET',
                '/api/stores/10/products',
                undefined,
                staffBToken
            );

            assert.equal(result.status, 403);
        }
    );

    await t.test(
        'Allow authorized product update',
        async () => {

            const result = await request(
                'PATCH',
                '/api/stores/10/products/101',
                {
                    name: 'Updated Store A Product'
                }
            );

            assert.equal(result.status, 200);

            assert.equal(
                result.data.product.name,
                'Updated Store A Product'
            );
        }
    );

    await t.test(
        'Reject product update in unauthorized store',
        async () => {

            const result = await request(
                'PATCH',
                '/api/stores/20/products/201',
                {
                    name: 'Unauthorized Update'
                }
            );

            assert.equal(result.status, 403);
        }
    );

    await t.test(
        'Reject foreign product ID inside authorized store',
        async () => {

            const result = await request(
                'PATCH',
                '/api/stores/10/products/201',
                {
                    name: 'Unauthorized Update'
                }
            );

            assert.equal(result.status, 404);
        }
    );

    await t.test(
        'Preserve products belonging to other tenants',
        async () => {

            const result = await request(
                'GET',
                '/api/stores/20/products',
                undefined,
                staffBToken
            );

            assert.equal(result.status, 200);

            assert.equal(
                result.data.products[0].name,
                'Store B Product'
            );
        }
    );

    await t.test(
        'Reject conflicting body store ID',
        async () => {

            const result = await request(
                'PATCH',
                '/api/stores/10/products/101',
                {
                    name: 'Invalid Update',
                    storeId: '20'
                }
            );

            assert.equal(result.status, 400);
        }
    );

    await t.test(
        'Reject conflicting query store ID',
        async () => {

            const result = await request(
                'GET',
                '/api/stores/10/products?storeId=20'
            );

            assert.equal(result.status, 400);
        }
    );

    await t.test(
        'Reject conflicting header store ID',
        async () => {

            const result = await request(
                'GET',
                '/api/stores/10/products',
                undefined,
                staffAToken,
                {
                    'x-store-id': '20'
                }
            );

            assert.equal(result.status, 400);
        }
    );

    await t.test(
        'Reject conflicting tenant ID alias',
        async () => {

            const result = await request(
                'GET',
                '/api/stores/10/products?tenantId=20'
            );

            assert.equal(result.status, 400);
        }
    );

    await t.test(
        'Allow matching store identifiers',
        async () => {

            const result = await request(
                'GET',
                '/api/stores/10/products?storeId=10',
                undefined,
                staffAToken,
                {
                    'x-store-id': '10'
                }
            );

            assert.equal(result.status, 200);
        }
    );

    await t.test(
        'Reject invalid store ID',
        async () => {

            const result = await request(
                'GET',
                '/api/stores/invalid/products'
            );

            assert.equal(result.status, 400);
        }
    );

    await t.test(
        'Reject negative store ID',
        async () => {

            const result = await request(
                'GET',
                '/api/stores/-10/products'
            );

            assert.equal(result.status, 400);
        }
    );

    await t.test(
        'Reject nonexistent store',
        async () => {

            const result = await request(
                'GET',
                '/api/stores/999/products'
            );

            assert.equal(result.status, 403);
        }
    );

    await t.test(
        'Reject inactive store',
        async () => {

            const result = await request(
                'PATCH',
                '/api/stores/30/products/101',
                {
                    name: 'Invalid Update'
                }
            );

            assert.equal(result.status, 403);
        }
    );

    await t.test(
        'Reject missing authentication token',
        async () => {

            const result = await request(
                'GET',
                '/api/stores/10/products',
                undefined,
                null
            );

            assert.equal(result.status, 401);
        }
    );

    await t.test(
        'Reject invalid authentication token',
        async () => {

            const result = await request(
                'GET',
                '/api/stores/10/products',
                undefined,
                'invalid-token'
            );

            assert.equal(result.status, 401);
        }
    );

    await t.test(
        'Reject unknown account',
        async () => {

            const result = await request(
                'GET',
                '/api/stores/10/products',
                undefined,
                await createTestToken('999')
            );

            assert.equal(result.status, 401);
        }
    );

    await t.test(
        'Reject inactive account',
        async () => {

            const result = await request(
                'PATCH',
                '/api/stores/10/products/101',
                {
                    name: 'Invalid Update'
                },
                inactiveToken
            );

            assert.equal(result.status, 403);
        }
    );

    await t.test(
        'Reject customer management permissions',
        async () => {

            const result = await request(
                'PATCH',
                '/api/stores/10/products/101',
                {
                    name: 'Customer Update'
                },
                customerToken
            );

            assert.equal(result.status, 403);
        }
    );

    await t.test(
        'Allow customer shopping in first store',
        async () => {

            const result = await request(
                'GET',
                '/api/stores/10/shop',
                undefined,
                customerToken
            );

            assert.equal(result.status, 200);
        }
    );

    await t.test(
        'Allow customer shopping in second store',
        async () => {

            const result = await request(
                'GET',
                '/api/stores/20/shop',
                undefined,
                customerToken
            );

            assert.equal(result.status, 200);
        }
    );

    await t.test(
        'Allow explicitly granted order permission',
        async () => {

            const result = await request(
                'GET',
                '/api/stores/10/orders'
            );

            assert.equal(result.status, 200);
        }
    );

    await t.test(
        'Reject missing operation-specific permission',
        async () => {

            const result = await request(
                'GET',
                '/api/stores/20/orders',
                undefined,
                staffBToken
            );

            assert.equal(result.status, 403);
        }
    );

    await t.test(
        'Reject automatic administrator tenant bypass',
        async () => {

            const result = await request(
                'GET',
                '/api/stores/10/products',
                undefined,
                adminToken
            );

            assert.equal(result.status, 403);
        }
    );

    await t.test(
        'Reject spoofed role header',
        async () => {

            const result = await request(
                'GET',
                '/api/stores/10/products',
                undefined,
                customerToken,
                {
                    'x-role': 'admin'
                }
            );

            assert.equal(result.status, 403);
        }
    );

    await t.test(
        'Reject missing authentication middleware context',
        async () => {

            const result = await request(
                'GET',
                '/api/test/missing-auth/10'
            );

            assert.equal(result.status, 401);
        }
    );

    await t.test(
        'Reject revoked permission using existing token',
        async () => {

            const originalPermissions =
                permissions.get('1:10');

            permissions.set('1:10', [
                'products:read'
            ]);

            try {

                const result = await request(
                    'PATCH',
                    '/api/stores/10/products/101',
                    {
                        name: 'Revoked Permission Update'
                    }
                );

                assert.equal(result.status, 403);

            } finally {

                permissions.set(
                    '1:10',
                    originalPermissions
                );
            }
        }
    );

    await t.test(
        'Fail closed when repository is unavailable',
        async () => {

            repositoryFailure = true;

            try {

                const result = await request(
                    'GET',
                    '/api/stores/10/products'
                );

                assert.equal(result.status, 500);

                assert.equal(
                    result.data.message,
                    'Internal server error'
                );

            } finally {

                repositoryFailure = false;
            }
        }
    );

    await t.test(
        'Confirm tenant data remains isolated',
        async () => {

            const resultA = await request(
                'GET',
                '/api/stores/10/products'
            );

            const resultB = await request(
                'GET',
                '/api/stores/20/products',
                undefined,
                staffBToken
            );

            assert.equal(resultA.status, 200);

            assert.equal(resultB.status, 200);

            assert.equal(
                resultA.data.products[0].name,
                'Updated Store A Product'
            );

            assert.equal(
                resultB.data.products[0].name,
                'Store B Product'
            );

            assert.notEqual(
                resultA.data.tenant.storeId,
                resultB.data.tenant.storeId
            );
        }
    );
});