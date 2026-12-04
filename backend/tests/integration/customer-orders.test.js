const assert = require('node:assert/strict');
const { test } = require('node:test');

test('customer order query pagination and tenant-scoped detail', async (suite) => {
    assert.match(process.env.DB_NAME || '', /^markethub_test_[a-z0-9_]+$/);
    const pool = require('../../src/config/database');
    const service = require('../../src/features/customer-orders/orders.service');
    suite.after(() => pool.end());

    const first = await service.getCustomerOrders(1, 1, 1, 1, 1);
    const second = await service.getCustomerOrders(1, 1, 1, 2, 1);
    assert.equal(first.orders.length, 1);
    assert.equal(first.hasMore, true);
    assert.equal(second.orders.length, 1);
    assert.notEqual(first.orders[0].id, second.orders[0].id);

    const empty = await service.getCustomerOrders(1, 1, 2, 1, 1);
    assert.deepEqual(empty, { orders: [], page: 1, limit: 1, hasMore: false });
    const filtered = await service.getCustomerOrders(1, 1, 1, 1, 20, 'refunded');
    assert.deepEqual(filtered.orders, []);

    const order = await service.getOrderDetails(1, 1, 1, 301);
    assert.equal(order.items.length, 1);
    assert.equal(order.items[0].title, 'First item');
    assert.equal(order.items[0].line_total, '10.50');
    assert.deepEqual((await service.getOrderDetails(1, 1, 1, 302)).items, []);
    await assert.rejects(service.getOrderDetails(1, 1, 2, 301), { statusCode: 404 });
    await assert.rejects(service.getOrderDetails(1, 1, 1, 303), { statusCode: 404 });
    await assert.rejects(service.getCustomerOrders(1, 1, 1, 1, 101), { statusCode: 400 });
});
