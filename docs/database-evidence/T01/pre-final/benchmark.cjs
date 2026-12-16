// Run beside a separately approved, loopback-only restored dataset.
const { randomUUID } = require('node:crypto');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
async function main() {
    const input = JSON.parse(readFileSync(process.argv[2], 'utf8'));
    const { baseUrl, dataset, mysqlVersion, scenarios } = input;
    assert.match(baseUrl, /^http:\/\/127\.0\.0\.1:[0-9]{4,5}$/);
    assert.ok(dataset && mysqlVersion && scenarios?.length);
    assert.equal(process.env.MARKETHUB_RESTORED_COPY_APPROVED, 'yes');
    const commit = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    const dirty = Boolean(execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' }).trim());
    for (const scenario of scenarios) {
        const { name, path, tokenEnv, samples = 30, warmup = 5 } = scenario;
        assert.match(path, /^\/api\/(?!\/)[^\s\\]+$/);
        assert.ok(Number.isInteger(samples) && samples >= 10 && samples <= 500);
        assert.ok(Number.isInteger(warmup) && warmup >= 0 && warmup <= 30);
        const token = tokenEnv ? process.env[tokenEnv] : undefined;
        if (tokenEnv) assert.ok(token);
        const checkout = scenario.checkout;
        if (checkout) {
            assert.ok(token && /^[1-9]\d*$/.test(String(checkout.storeId)) &&
                /^[1-9]\d*$/.test(String(checkout.productId)));
            assert.equal(path, '/api/stores/' + checkout.storeId + '/checkout');
            assert.match(checkout.shippingCountry, /^[A-Z]{2}$/);
            assert.ok(checkout.shippingCity);
        }
        async function post(route, body, key) {
            return fetch(baseUrl + route, { method: 'POST', redirect: 'error',
                signal: AbortSignal.timeout(10000), headers: {
                    Authorization: 'Bearer ' + token, 'Content-Type': 'application/json',
                    ...(key && { 'Idempotency-Key': key })
                }, body: JSON.stringify(body) });
        }
        const observations = [];
        let failures = 0;
        let warmupFailures = 0;
        for (let i = -warmup; i < samples; i++) {
            try {
                let fingerprint;
                if (checkout) {
                    // Each round consumes one unit. Use a dedicated stocked product and buyer.
                    const cartUrl = '/api/cart/' + checkout.storeId;
                    const cleared = await fetch(baseUrl + cartUrl, { method: 'DELETE',
                        redirect: 'error', headers: { Authorization: 'Bearer ' + token },
                        signal: AbortSignal.timeout(10000) });
                    if (!cleared.ok) throw new Error('cart reset');
                    await cleared.arrayBuffer();
                    const add = await post(cartUrl + '/items', { productId: checkout.productId, quantity: 1 }, randomUUID());
                    if (!add.ok) throw new Error('cart seed');
                    await add.arrayBuffer();
                    const quote = await post(path + '/quote', {});
                    if (!quote.ok) throw new Error('checkout quote');
                    fingerprint = (await quote.json()).cartFingerprint;
                    if (!fingerprint) throw new Error('quote fingerprint');
                }
                const start = performance.now();
                const response = checkout ? await post(path, {
                    shippingCity: checkout.shippingCity, shippingCountry: checkout.shippingCountry,
                    payment: { method: 'cod' }, cartFingerprint: fingerprint
                }, randomUUID()) : await fetch(baseUrl + path, { redirect: 'error',
                    headers: token ? { Authorization: 'Bearer ' + token } : {},
                    signal: AbortSignal.timeout(10000) });
                await response.arrayBuffer();
                if (checkout ? response.status !== 201 : !response.ok) throw new Error('unsuccessful response');
                if (i >= 0) observations.push(performance.now() - start);
            } catch {
                if (i >= 0) failures++;
                else warmupFailures++;
            }
        }
        observations.sort((a, b) => a - b);
        const n = observations.length;
        const median = n ? (observations[Math.floor((n - 1) / 2)] + observations[Math.floor(n / 2)]) / 2 : null;
        console.log(JSON.stringify({ commit, dirty, dataset, mysqlVersion, name, samples, warmup, warmupFailures, failures,
            medianMs: median, p95Ms: n ? observations[Math.ceil(n * 0.95) - 1] : null, observationsMs: observations }));
        if (failures || warmupFailures) process.exitCode = 1;
    }
}
main().catch(() => { console.error('Check the approved loopback benchmark manifest and credentials.'); process.exitCode = 1; });
