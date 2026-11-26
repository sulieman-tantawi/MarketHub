const express = require('express');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const crypto = require('node:crypto');

const {
    createRedisClient
} = require('../src/config/redis');



const {
    createCartRepository
} = require('../src/repositories/cart.repository');

const {
    createCartService
} = require('../src/services/cart.service');

const {
    createCartRouter
} = require('../src/routes/cart.routes');

process.env.JWT_SECRET =
    crypto.randomBytes(64).toString('hex');

test('Shopping Cart API integration', async (t) => {

    const redisClient = createRedisClient(
        'redis://127.0.0.1:6379'
    );

    await redisClient.connect();

    const prefix =
        `markethub:test:cart:${crypto.randomUUID()}`;

    const repository = createCartRepository(
        redisClient,
        {
            prefix,
            ttl: 60
        }
    );

    t.after(async () => {
        try {
            for (const storeId of ['10', '20']) {
                for (const userId of ['1', '2']) {
                    await repository.clearCart(
                        storeId,
                        userId
                    );
                }
            }
        } finally {
            if (redisClient.isOpen) {
                await redisClient.quit();
            }
        }
    });

    const accessRepository = {

        async canAccessStore(userId, storeId) {

            return (
                ['1', '2'].includes(userId) &&
                ['10', '20'].includes(storeId)
            );
        },

        async productExistsInStore(
            storeId,
            productId
        ) {

            const products = {
                '10': ['101', '102'],
                '20': ['201']
            };

            return (
                products[storeId]?.includes(productId)
                === true
            );
        }
    };

    const app = express();
    const { sessionService, createTestToken } = require('./helpers/session.helper').createTestSessionHelper();
    app.locals.sessionService = sessionService;

    app.use(express.json());

    const cartService = createCartService(
        repository,
        accessRepository
    );

    app.use(
        '/api/cart',
        createCartRouter(cartService)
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
    const secondToken = await createTestToken('2');

    async function request(
        method,
        path,
        body,
        authToken = token
    ) {

        const headers = {
            'Content-Type': 'application/json'
        };

        if (authToken) {
            headers.Authorization =
                `Bearer ${authToken}`;
        }

        const response = await fetch(
            baseUrl + '/api/cart' + path,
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

    await t.test('Get empty cart', async () => {

        const result = await request('GET', '/10');

        assert.equal(result.status, 200);
        assert.deepEqual(result.data.items, []);
        assert.equal(result.data.totalItems, 0);
    });

    await t.test('Add product to cart', async () => {

        const result = await request(
            'POST',
            '/10/items',
            {
                productId: '101',
                quantity: 2
            }
        );

        assert.equal(result.status, 200);
        assert.equal(
            result.data.cart.totalItems,
            2
        );
    });

    await t.test('Increase existing quantity', async () => {

        const result = await request(
            'POST',
            '/10/items',
            {
                productId: '101',
                quantity: 3
            }
        );

        assert.equal(result.status, 200);
        assert.equal(
            result.data.cart.totalItems,
            5
        );
    });

    await t.test('Update product quantity', async () => {

        const result = await request(
            'PATCH',
            '/10/items/101',
            { quantity: 4 }
        );

        assert.equal(result.status, 200);
        assert.equal(
            result.data.cart.totalItems,
            4
        );
    });

    await t.test('Reject negative quantity', async () => {

        const result = await request(
            'POST',
            '/10/items',
            {
                productId: '101',
                quantity: -1
            }
        );

        assert.equal(result.status, 400);
    });

    await t.test('Reject excessive quantity', async () => {

        const result = await request(
            'POST',
            '/10/items',
            {
                productId: '101',
                quantity: 100
            }
        );

        assert.equal(result.status, 400);
    });

    await t.test('Reject accumulated quantity overflow', async () => {

        const result = await request(
            'POST',
            '/10/items',
            {
                productId: '101',
                quantity: 99
            }
        );

        assert.equal(result.status, 409);

        const cart = await request('GET', '/10');

        assert.equal(cart.data.totalItems, 4);
    });

    await t.test('Reject client supplied price', async () => {

        const result = await request(
            'POST',
            '/10/items',
            {
                productId: '101',
                quantity: 1,
                price: 0
            }
        );

        assert.equal(result.status, 400);
    });

    await t.test('Reject another user ID', async () => {

        const result = await request(
            'POST',
            '/10/items',
            {
                productId: '101',
                quantity: 1,
                userId: '2'
            }
        );

        assert.equal(result.status, 400);
    });

    await t.test('Reject product from another store', async () => {

        const result = await request(
            'POST',
            '/10/items',
            {
                productId: '201',
                quantity: 1
            }
        );

        assert.equal(result.status, 404);
    });

    await t.test('Reject unauthorized store', async () => {

        const result = await request(
            'GET',
            '/999'
        );

        assert.equal(result.status, 403);
    });

    await t.test('Reject missing token', async () => {

        const result = await request(
            'GET',
            '/10',
            undefined,
            null
        );

        assert.equal(result.status, 401);
    });

    await t.test('Reject invalid token', async () => {

        const result = await request(
            'GET',
            '/10',
            undefined,
            'invalid-token'
        );

        assert.equal(result.status, 401);
    });

    await t.test('Isolate carts between users', async () => {

        const result = await request(
            'GET',
            '/10',
            undefined,
            secondToken
        );

        assert.equal(result.status, 200);
        assert.deepEqual(result.data.items, []);

        const original = await request(
            'GET',
            '/10'
        );

        assert.equal(
            original.data.totalItems,
            4
        );
    });

    await t.test('Isolate carts between stores', async () => {

        const result = await request(
            'POST',
            '/20/items',
            {
                productId: '201',
                quantity: 2
            }
        );

        assert.equal(result.status, 200);
        assert.equal(
            result.data.cart.totalItems,
            2
        );

        const original = await request(
            'GET',
            '/10'
        );

        assert.equal(
            original.data.totalItems,
            4
        );
    });

    await t.test('Verify Redis storage', async () => {

        const key = repository.getKey('10', '1');

        const quantity = await redisClient.hGet(
            key,
            '101'
        );

        assert.equal(quantity, '4');
    });

    await t.test('Verify cart expiration TTL', async () => {

        const key = repository.getKey('10', '1');

        const ttl = await redisClient.ttl(key);

        assert.ok(ttl > 0);
        assert.ok(ttl <= 60);
    });

    await t.test('Handle concurrent additions atomically', async () => {

        const results = await Promise.all(
            Array.from({ length: 10 }, () =>
                request(
                    'POST',
                    '/10/items',
                    {
                        productId: '102',
                        quantity: 1
                    }
                )
            )
        );

        for (const result of results) {
            assert.equal(result.status, 200);
        }

        const key = repository.getKey('10', '1');

        const quantity = await redisClient.hGet(
            key,
            '102'
        );

        assert.equal(quantity, '10');
    });

    await t.test('Remove product from cart', async () => {

        const result = await request(
            'DELETE',
            '/10/items/101'
        );

        assert.equal(result.status, 200);

        assert.equal(
            result.data.cart.items.some(
                item => item.productId === '101'
            ),
            false
        );
    });

    await t.test('Reject removing nonexistent product', async () => {

        const result = await request(
            'DELETE',
            '/10/items/999'
        );

        assert.equal(result.status, 404);
    });

    await t.test('Clear cart', async () => {

        const result = await request(
            'DELETE',
            '/10'
        );

        assert.equal(result.status, 200);

        assert.deepEqual(
            result.data.cart.items,
            []
        );

        assert.equal(
            result.data.cart.totalItems,
            0
        );
    });

    await t.test('Preserve other store after clearing cart', async () => {

        const result = await request(
            'GET',
            '/20'
        );

        assert.equal(result.status, 200);
        assert.equal(result.data.totalItems, 2);
    });

    await t.test('Verify cart key deletion', async () => {

        const key = repository.getKey('10', '1');

        const exists = await redisClient.exists(key);

        assert.equal(exists, 0);
    });
});