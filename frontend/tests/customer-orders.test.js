import assert from 'node:assert/strict';
import { test } from 'node:test';
import { customerOrdersApi, historyOrderId } from '../src/features/customer-orders/orders.api.js';

test('uses requested page size and status and parses a confirmation link', async (suite) => {
    const seen = [];
    const originalFetch = globalThis.fetch;
    suite.after(() => { globalThis.fetch = originalFetch; });
    globalThis.fetch = async (url, options) => {
        seen.push({ url: new URL(url), options });
        return new Response(JSON.stringify({ orders: [], hasMore: false }), { status: 200 });
    };
    const client = customerOrdersApi();
    assert.deepEqual(await client.list(2, 10, 'shipped'), { orders: [], hasMore: false });
    await client.details(historyOrderId('?orderId=301'));
    assert.equal(seen[0].url.searchParams.get('page'), '2');
    assert.equal(seen[0].url.searchParams.get('status'), 'shipped');
    assert.equal(seen[0].url.searchParams.has('customerId'), false);
    assert.equal(seen[0].options.credentials, 'include');
    assert.match(seen[1].url.pathname, /\/301$/);
    assert.equal(historyOrderId('?orderId=-1'), null);
});
