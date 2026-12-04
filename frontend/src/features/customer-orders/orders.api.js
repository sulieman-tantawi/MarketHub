const baseUrl = import.meta.env?.VITE_API_URL || 'http://localhost:5000';

export function customerOrdersApi(scope, path = '/api/customer-orders') {
    async function request(suffix, params, signal) {
        const query = new URLSearchParams({ ...scope, ...params });
        const response = await fetch(baseUrl + path + suffix + '?' + query, {
            signal,
            credentials: 'include'
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || 'Unable to load order history.');
        return data;
    }

    return {
        list: (page = 1, limit = 10, status = '', signal) =>
            request('', { page, limit, ...(status ? { status } : {}) }, signal),
        details: (orderId, signal) => request('/' + encodeURIComponent(orderId), {}, signal)
    };
}

export function historyOrderId(search) {
    const id = Number(new URLSearchParams(search).get('orderId'));
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}
